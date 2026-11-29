// ============================================================================
//  Downtown Montréal at night, painted once into a canvas: the backdrop behind Silo No. 5's windows and its ending (and the sky over
//  the Guimard entrance in La Ville Souterraine). Mount Royal with its lit cross and the transmitter's red light, the towers kept under
//  the summit (the city's own rule), Place Ville Marie, 1000 de La Gauchetière's copper roof, 1250 René-Lévesque's crown, the half-moon
//  windows of the Château Champlain, the floodlit Sun Life, the dark Tour de la Bourse, and the low roofs of Griffintown in front.
//  cityCanvas(w, h) returns { canvas, pvm: [fx, fy] } (where Place Ville Marie's beacon sits, as fractions of the picture).
// ============================================================================
export function cityCanvas(W = 2048, H = 640, seed = 5) {
  const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
  let s = seed; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const yH = H * 0.74;/* the horizon: the city's feet */
  // the sky: ink overhead, the city's own orange glow low down
  let gr = g.createLinearGradient(0, 0, 0, yH); gr.addColorStop(0, '#03050c'); gr.addColorStop(.45, '#0a1024'); gr.addColorStop(.78, '#241e3a'); gr.addColorStop(1, '#5c3a44');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) { const y = rn() * yH * .55; g.fillStyle = `rgba(230,235,255,${.15 + rn() * .45})`; g.fillRect(rn() * W, y, rn() < .1 ? 2 : 1, rn() < .1 ? 2 : 1); }
  // a few low clouds lit from below
  for (let i = 0; i < 9; i++) { const cx = rn() * W, cy = yH * (.35 + rn() * .3), rw = 120 + rn() * 260; const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rw); cg.addColorStop(0, 'rgba(120,80,96,.16)'); cg.addColorStop(1, 'rgba(120,80,96,0)'); g.fillStyle = cg; g.save(); g.translate(cx, cy); g.scale(1, .22); g.translate(-cx, -cy); g.fillRect(cx - rw, cy - rw, rw * 2, rw * 2); g.restore(); }
  // Mount Royal: a long dark hump, its east summit with the cross
  const mx = W * .3, mw = W * .24, mh = H * .36, mtn = x => { const a = (x - mx) / mw, b = (x - W * .47) / (W * .1); return mh * Math.exp(-a * a * 1.6) * (1 + .05 * Math.sin(x * .05)) + mh * .32 * Math.exp(-b * b); };
  g.beginPath(); g.moveTo(0, yH); let top = yH, topX = mx; for (let x = 0; x <= W; x += 4) { const y = yH - mtn(x); g.lineTo(x, y); if (y < top) { top = y; topX = x; } } g.lineTo(W, yH); g.closePath();
  gr = g.createLinearGradient(0, top, 0, yH); gr.addColorStop(0, '#111827'); gr.addColorStop(1, '#090c16'); g.fillStyle = gr; g.fill();
  for (let i = 0; i < 70; i++) { const x = mx - mw * 1.1 + rn() * mw * 2.2, y = yH - mtn(x) * rn() * .85; g.fillStyle = rn() < .7 ? 'rgba(255,200,120,.55)' : 'rgba(220,230,255,.4)'; g.fillRect(x, y, 1.5, 1.5); }/* the lamps of the paths */
  // the transmitter on the summit, its red light
  const tx = topX + W * .045, ty = yH - mtn(tx); g.fillStyle = '#1a2032'; g.fillRect(tx - 1.5, ty - H * .09, 3, H * .09); g.fillRect(tx - 5, ty - H * .02, 10, H * .02);
  let rg = g.createRadialGradient(tx, ty - H * .09, 0, tx, ty - H * .09, 10); rg.addColorStop(0, 'rgba(255,60,50,.9)'); rg.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = rg; g.fillRect(tx - 10, ty - H * .09 - 10, 20, 20);
  // the cross: white, haloed
  const cx = topX - W * .02, cy = yH - mtn(cx) - 2, ch = H * .075; rg = g.createRadialGradient(cx, cy - ch * .6, 0, cx, cy - ch * .6, ch * 1.6); rg.addColorStop(0, 'rgba(220,228,255,.55)'); rg.addColorStop(1, 'rgba(220,228,255,0)'); g.fillStyle = rg; g.fillRect(cx - ch * 1.6, cy - ch * 2.2, ch * 3.2, ch * 3.2);
  g.fillStyle = '#f6f8ff'; g.fillRect(cx - 2.5, cy - ch, 5, ch); g.fillRect(cx - ch * .3, cy - ch * .78, ch * .6, 4);
  const cap = yH - mtn(topX) + 8;/* no tower above the mountain: the city's own rule */
  // windows: a grid, some lit
  // windows: the whole grid in dark glass (a floor line between rows), some lit, whole floors now and then (the cleaners)
  const win = (x, y, w, h, cw, chh, p, cols) => { for (let yy = y + 4; yy < y + h - 2; yy += chh) { const floor = rn() < .05; g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 1, yy - 1, w - 2, 1);
      for (let xx = x + 2; xx < x + w - 2; xx += cw) { const ww = Math.max(1, cw - 2), hh = Math.max(1, chh - 2); if (floor || rn() < p) { g.fillStyle = cols[(rn() * cols.length) | 0]; g.globalAlpha = .55 + rn() * .45; g.fillRect(xx, yy, ww, hh); g.globalAlpha *= .35; g.fillRect(xx - .5, yy - .5, ww + 1, hh + 1); }
        else { g.fillStyle = 'rgba(110,130,170,' + (.06 + rn() * .08) + ')'; g.globalAlpha = 1; g.fillRect(xx, yy, ww, hh); } } } g.globalAlpha = 1; };
  const WARM = ['#ffd890', '#ffcf7a', '#ffe6b0', '#f0f4ff', '#bfe0ff'], COOL = ['#dfe8ff', '#bcd4ff', '#ffffff', '#ffe2a8'];
  // a tower: its tiers (setbacks, narrower going up), shaded darker toward the sky and warmer toward the street, a lit cornice on each tier,
  // a penthouse and sometimes a mast with its red light
  const tower = (x, w, h, col, p = .25, cols = WARM, cw = 5, chh = 6, o = {}) => { const y = Math.max(cap, yH - h), st = o.set ?? (w > 26 && h > H * .12 && rn() < .5 ? 1 + (rn() * 2 | 0) : 0), step = Math.min(18, (yH - y) * .18);
    for (let i = 0; i <= st; i++) { const k = 1 - .2 * (st - i), bw = Math.max(8, w * k), bx = x + (w - bw) / 2, by = y + i * step;
      g.fillStyle = col; g.fillRect(bx, by, bw, yH - by); const sg = g.createLinearGradient(0, by, 0, yH); sg.addColorStop(0, 'rgba(0,0,0,.2)'); sg.addColorStop(1, 'rgba(255,150,100,.07)'); g.fillStyle = sg; g.fillRect(bx, by, bw, yH - by);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(bx, by, 2, yH - by); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(bx + bw - 3, by, 3, yH - by);
      win(bx, by + 3, bw, (i < st ? step : yH - by) - 3, cw, chh, p, cols); g.fillStyle = 'rgba(190,200,225,.2)'; g.fillRect(bx - 1, by, bw + 2, 2); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(bx, by + 2, bw, 1.2); }
    if (!o.bare) { const tw = Math.max(8, w * (1 - .2 * st)); if (rn() < .7) { g.fillStyle = col; g.fillRect(x + w / 2 - tw * .22, y - 5, tw * .44, 5); }
      if (rn() < .35) { const mx = x + w * (.3 + rn() * .4), mh = 10 + rn() * 16; g.fillStyle = '#1a1e2c'; g.fillRect(mx - .6, y - 5 - mh, 1.2, mh); const rg2 = g.createRadialGradient(mx, y - 5 - mh, 0, mx, y - 5 - mh, 5); rg2.addColorStop(0, 'rgba(255,60,50,.9)'); rg2.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = rg2; g.fillRect(mx - 5, y - 10 - mh, 10, 10); } }
    return y; };
  // back row: many towers, dim
  for (let x = W * .36; x < W * .97;) { const w = 18 + rn() * 40, h = H * (.08 + rn() * .2); tower(x, w, h, rn() < .5 ? '#0c1222' : '#10162a', .18); x += w + rn() * 10; }
  // the landmarks
  let y = tower(W * .535, 42, H * .4, '#121a2e', .3, COOL, 4, 5, { set: 0, bare: 1 }); g.fillStyle = '#e8f0ff'; g.fillRect(W * .535 + 6, y - 6, 30, 5); g.fillRect(W * .535 + 14, y - 12, 14, 6);/* 1250 René-Lévesque, its crown */
  const pvx = W * .615, pw = 78; y = tower(pvx, pw, H * .37, '#151c30', .42, COOL, 4, 5, { set: 0, bare: 1 }); g.fillStyle = '#0a0f1c'; g.fillRect(pvx, y, 12, 26); g.fillRect(pvx + pw - 12, y, 12, 26);/* Place Ville Marie, its notched corners */
  const pvm = [(pvx + pw / 2) / W, (y - 4) / H]; g.fillStyle = '#f4f8ff'; g.fillRect(pvx + pw / 2 - 2, y - 6, 4, 6);
  const gx = W * .7, gw = 54; y = tower(gx, gw, H * .41, '#111a2c', .35, WARM, 4, 5, { set: 0, bare: 1 });/* 1000 de La Gauchetière and its copper pyramid */
  g.fillStyle = '#4a9a88'; g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + gw / 2, y - 34); g.lineTo(gx + gw, y); g.fill(); g.strokeStyle = '#bff0e0'; g.lineWidth = 1.2; g.stroke();
  y = tower(W * .48, 48, H * .25, '#141626', 0, WARM, { set: 0, bare: 1 });/* the Château Champlain: half-moon windows */
  for (let yy = y + 6; yy < yH - 6; yy += 9) for (let xx = W * .48 + 5; xx < W * .48 + 44; xx += 7) { g.fillStyle = rn() < .4 ? '#ffd48a' : '#24283a'; g.beginPath(); g.arc(xx + 2, yy + 3, 2.4, Math.PI, 0); g.lineTo(xx + 4.4, yy + 6); g.lineTo(xx - .4, yy + 6); g.fill(); }
  const sx = W * .655, sw = 84, sy = yH - H * .17; gr = g.createLinearGradient(0, sy, 0, yH); gr.addColorStop(0, '#b89a70'); gr.addColorStop(1, '#5a4634'); g.fillStyle = gr; g.fillRect(sx, sy, sw, yH - sy);/* the Sun Life, floodlit stone */
  g.fillStyle = 'rgba(60,40,24,.6)'; for (let xx = sx + 6; xx < sx + sw - 4; xx += 8) g.fillRect(xx, sy + 10, 3, yH - sy - 14); g.fillStyle = '#d8bc90'; g.fillRect(sx - 2, sy, sw + 4, 4); g.fillRect(sx + 14, sy - 10, sw - 28, 10);
  y = tower(W * .8, 46, H * .29, '#0b0b12', .12, WARM, 6, 7, { set: 0, bare: 1 }); g.fillStyle = 'rgba(200,210,255,.18)'; for (const k of [0, 42]) g.fillRect(W * .8 + k, y, 4, yH - y);/* the Tour de la Bourse, dark, its corner piers */
  for (let i = 0; i < 9; i++) { const x = W * (.38 + rn() * .6), w = 22 + rn() * 26, h = H * (.06 + rn() * .1); tower(x, w, h, '#0d1120', .3); }
  // front: the low roofs of Griffintown and the old port, their street lamps
  for (let x = 0; x < W;) { const w = 14 + rn() * 50, h = H * (.015 + rn() * .045); g.fillStyle = rn() < .5 ? '#06070c' : '#080a10'; g.fillRect(x, yH - h, w, h + 2); win(x, yH - h, w, h, 5, 5, .2, WARM); x += w; }
  g.fillStyle = '#05060a'; g.fillRect(0, yH, W, H - yH);
  for (let i = 0; i < 160; i++) { const x = rn() * W, yy = yH + 2 + rn() * (H - yH) * .5; rg = g.createRadialGradient(x, yy, 0, x, yy, 6); rg.addColorStop(0, 'rgba(255,170,80,.8)'); rg.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = rg; g.fillRect(x - 6, yy - 6, 12, 12); }
  for (let k = 0; k < 2; k++) { const yy = yH + 10 + k * 7; for (let x = 0; x < W; x += 3) { g.fillStyle = k ? 'rgba(255,80,60,.5)' : 'rgba(255,240,210,.55)'; if (rn() < .55) g.fillRect(x, yy + Math.sin(x * .01) * 2, 2, 1.2); } }/* the expressway, its lights both ways */
  // haze along the horizon
  gr = g.createLinearGradient(0, yH - H * .12, 0, yH + 8); gr.addColorStop(0, 'rgba(120,80,90,0)'); gr.addColorStop(1, 'rgba(150,96,90,.28)'); g.fillStyle = gr; g.fillRect(0, yH - H * .12, W, H * .12 + 8);
  return { canvas: o, pvm, horizon: yH / H };
}
