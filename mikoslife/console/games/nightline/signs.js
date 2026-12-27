// NIGHTLINE: every shop sign in the city, drawn once into a big picture. All names are made up.
import * as THREE from 'three';
import { mulberry } from './net.js';

// 96 shop names (all invented), 32 upright signs
export const SIGN_H = 96, SIGN_V = 32;
const SIGN_NAMES = ['Koi Lounge', 'Volt Bar', 'Hotel Orbit', 'Ramen till 4', 'Subfloor', 'Chrome & Sons', 'Lucky Eight', 'Midori', 'Weightless', 'Nova Motel', 'Synth Cafe', 'Afterglow',
  'Night Owl', 'Static FM', 'Byte Arcade', 'Kaiju Karaoke', 'Parts & Tyres', 'The Diner', 'Golden Heron', 'Motel 99', 'Cyber Noodle', 'Blue Kettle', 'Apex Garage', 'Halcyon FM',
  'Corner Slice', 'Vinyl', 'Neon Dreams', 'Tattoo', 'Open late', 'Disco Volta', 'Pharmacy', 'Pillow Hotel', 'Rice & Tide', 'Ten Pin', 'Tin Radio', 'Turbo Wash',
  'Midnight Books', 'Radio 77', 'Exit 9', 'Port Halcyon', 'Mama Rosa', 'Tea & Rain', 'Dumpling House', 'The Velvet Room', 'Bright Teeth', 'Cobalt', 'Fox & Wire', 'Locksmith',
  'Paper Lantern', 'Hello Stranger', 'Bakery', 'Low Tide', 'Sugar & Smoke', 'The Aquarium', 'Copy Shop', 'Lost Property', 'Umbrellas', 'Hot Pot', 'Dry Clean', 'Film Lab',
  'Orchid', 'Second Sun', 'Tin Soldier', 'Barber', 'Rosewater', 'Eleven', 'The Understudy', 'Moth', 'Coffee, black', 'Flowers', 'Gold & Silver', 'Night Swim',
  'Satellite', 'Kiosk', 'Pawn & Loan', 'The Piano', 'Lemon Tree', 'Hush', 'Patient Fish', 'Opticians', 'Overpass', 'Mirror Mirror', 'Saint Elmo', 'Pinball',
  'Shoe Repair', 'Curry & Thunder', 'Room 204', 'The Long Bar', 'Electric Eel', 'Marble', 'Ferry Tickets', 'Marigold', 'Crooked Door', 'Cassette', 'North Star', 'Good Luck'];
const VNAMES = ['BAR', 'HOTEL', 'OPEN', '24H', 'CLUB', 'NOODLE', 'DINER', 'LIVE', 'ARCADE', 'MOTEL', 'KARAOKE', 'GAMES', 'JAZZ', 'TAXI', 'DRINKS', 'NEON', 'SPA', 'PARKING', 'RAMEN', 'ROOMS', 'PIZZA', 'SHOW', 'TEA', 'DANCE', 'BOOKS', 'FILM', 'SOUP', 'KEYS', 'GRILL', 'CAFE', 'POOL', 'RADIO'];
const NEON = ['#00e5ff', '#ff2a9a', '#b03aff', '#ff8a1a', '#2aff8a', '#3a7aff', '#ff3040', '#ffe02a', '#fff2dc'];
const FACES = ['italic 900 S "Arial Black", Impact, sans-serif', '700 S "Avenir Next", "Trebuchet MS", sans-serif', 'italic 700 S Georgia, serif', '700 S "Courier New", monospace', '800 S "Avenir Next Condensed", "Arial Narrow", sans-serif', '400 S "Brush Script MT", "Snell Roundhand", cursive', '700 S "Futura", "Century Gothic", sans-serif', '900 S "American Typewriter", Rockwell, serif'];

function icon(x, k, cx, cy, r, col) { // small neon drawings beside the name
  x.beginPath();
  if (k === 0) { x.arc(cx, cy, r, 0, 7); x.moveTo(cx + r * 0.5, cy); x.arc(cx, cy, r * 0.5, 0, 7); }
  else if (k === 1) for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  else if (k === 2) { x.arc(cx, cy, r, 0.6, 5.7); x.arc(cx + r * 0.45, cy, r * 0.72, 5.3, 1.0, true); x.closePath(); }
  else if (k === 3) { x.moveTo(cx - r, cy); x.quadraticCurveTo(cx, cy - r, cx + r * 0.6, cy); x.quadraticCurveTo(cx, cy + r, cx - r, cy); x.moveTo(cx + r * 0.6, cy); x.lineTo(cx + r, cy - r * 0.5); x.lineTo(cx + r, cy + r * 0.5); x.closePath(); }
  else if (k === 4) { x.moveTo(cx - r * 0.8, cy - r * 0.4); x.lineTo(cx - r * 0.55, cy + r * 0.8); x.lineTo(cx + r * 0.45, cy + r * 0.8); x.lineTo(cx + r * 0.7, cy - r * 0.4); x.closePath(); x.moveTo(cx - r * 0.2, cy - r * 0.6); x.quadraticCurveTo(cx - r * 0.5, cy - r, cx - r * 0.1, cy - r * 1.2); }
  else if (k === 5) { x.moveTo(cx - r * 0.2, cy - r); x.lineTo(cx - r * 0.6, cy + r * 0.1); x.lineTo(cx, cy + r * 0.1); x.lineTo(cx - r * 0.2, cy + r); x.lineTo(cx + r * 0.6, cy - r * 0.25); x.lineTo(cx, cy - r * 0.25); x.closePath(); }
  else if (k === 6) { x.moveTo(cx - r, cy - r * 0.6); x.lineTo(cx, cy + r * 0.2); x.lineTo(cx + r, cy - r * 0.6); x.closePath(); x.moveTo(cx, cy + r * 0.2); x.lineTo(cx, cy + r * 0.9); x.moveTo(cx - r * 0.5, cy + r * 0.9); x.lineTo(cx + r * 0.5, cy + r * 0.9); }
  else for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.moveTo(cx + Math.cos(a) * r * 0.3, cy + Math.sin(a) * r * 0.3); x.arc(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65, r * 0.32, a + Math.PI, a + Math.PI * 3); }
  x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 14; x.lineWidth = 4; x.stroke(); x.shadowBlur = 0; x.globalAlpha = 0.7; x.strokeStyle = '#fff'; x.lineWidth = 1.4; x.stroke(); x.globalAlpha = 1;
}
export function makeSignAtlas(names = SIGN_NAMES, up = VNAMES, seed = 77) {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 2048;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 2048);
  const R = mulberry(seed), any = (a) => a[Math.floor(R() * a.length)];
  for (let i = 0; i < SIGN_H; i++) {
    const cx = (i % 8) * 512, cy = Math.floor(i / 8) * 128, style = i % 6, col = any(NEON); let col2 = any(NEON); if (col2 === col) col2 = '#ffffff';
    x.save(); x.beginPath(); x.rect(cx + 2, cy + 2, 508, 124); x.clip(); x.translate(cx, cy);
    x.fillStyle = '#07060c'; x.fillRect(0, 0, 512, 128);
    let name = names[i], ink = '#fff', solid = false, tx = 256, room = 440;
    if (style === 1) { solid = true; const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, col); g.addColorStop(1, '#0a0a12'); x.globalAlpha = 0.62; x.fillStyle = g; x.fillRect(8, 8, 496, 112); x.globalAlpha = 1; }  // lightbox
    else if (style === 3) { x.fillStyle = '#d8d4c6'; x.globalAlpha = 0.55; x.fillRect(8, 8, 496, 112); x.globalAlpha = 1; solid = true; ink = '#14121a'; x.fillStyle = col; x.globalAlpha = 0.6; x.fillRect(8, 100, 496, 20); x.globalAlpha = 1; }        // backlit white panel
    else if (style === 0) { x.strokeStyle = col2; x.shadowColor = col2; x.shadowBlur = 16; x.lineWidth = 4; x.beginPath(); x.roundRect(14, 14, 484, 100, 26); x.stroke(); x.shadowBlur = 0; }
    else if (style === 4) { x.strokeStyle = col2; x.shadowColor = col2; x.shadowBlur = 12; x.lineWidth = 3; for (const y of [18, 110]) { x.beginPath(); x.moveTo(24, y); x.lineTo(488, y); x.stroke(); } x.shadowBlur = 0; }
    else if (style === 5) { for (let k = 0; k < 24; k++) for (const y of [14, 114]) { x.fillStyle = '#ffdf9a'; x.shadowColor = '#ffb84a'; x.shadowBlur = 8; x.beginPath(); x.arc(20 + k * 20.5, y, 3.6, 0, 7); x.fill(); } x.shadowBlur = 0; }
    if (style === 2 || (style === 0 && R() < 0.6)) { icon(x, Math.floor(R() * 8), 74, 64, 30, col2); tx = 292; room = 350; }
    const face = FACES[(i * 5 + Math.floor(i / 8)) % FACES.length]; if (R() < 0.3) name = name.toUpperCase();
    let fs = 78; do { fs -= 3; x.font = face.replace('S', fs + 'px'); } while (x.measureText(name).width > room && fs > 22);
    x.textAlign = 'center'; x.textBaseline = 'middle'; const ty = style === 3 ? 56 : 67;
    if (solid) { x.fillStyle = ink; x.globalAlpha = 0.95; x.fillText(name, tx, ty); }
    else { x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 24; x.lineWidth = 6; x.strokeText(name, tx, ty); x.shadowBlur = 0; x.lineWidth = 1.5; x.fillStyle = '#fff'; x.globalAlpha = 0.86; x.fillText(name, tx, ty); }
    x.restore();
  }
  for (let i = 0; i < SIGN_V; i++) {
    const cx = i * 128, col = any(NEON), box = i % 3 === 1;
    x.save(); x.beginPath(); x.rect(cx + 2, 1538, 124, 508); x.clip(); x.translate(cx, 1536);
    x.fillStyle = '#07060c'; x.fillRect(0, 0, 128, 512);
    if (box) { x.fillStyle = col; x.globalAlpha = 0.55; x.fillRect(8, 8, 112, 496); x.globalAlpha = 1; }
    else { x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 16; x.lineWidth = 4; x.beginPath(); x.roundRect(10, 10, 108, 492, i % 3 ? 4 : 40); x.stroke(); x.shadowBlur = 0; }
    const word = up[i], step = Math.min(92, 450 / word.length);
    x.font = FACES[(i * 3) % FACES.length].replace('italic ', '').replace('S', Math.min(80, step * 0.98) + 'px'); x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let k = 0; k < word.length; k++) { const y = 258 + (k - (word.length - 1) / 2) * step; if (!box) { x.shadowColor = col; x.shadowBlur = 20; x.strokeStyle = col; x.lineWidth = 6; x.strokeText(word[k], 64, y); x.shadowBlur = 0; } x.fillStyle = '#fff'; x.fillText(word[k], 64, y); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
