// The owner's own club pictures: art/crests/<id>.png, looked for once, at home only. Each is cut to what is drawn on it and put in the middle
// of a square. The menus take the picture (OWN), the shirts of the pitch one small sheet of all of them (SHEET), the card shirts the square (SQ).
import { TEAMS } from '../data/teams.js';
export const OWN = new Map(), SQ = new Map(), SLOT = new Map(), CARDS = new Set();
export const SHEET = document.createElement('canvas'); SHEET.width = SHEET.height = 1024; // four by four
const wait = []; /** called when the pictures are in */
export const onCrests = (f) => { wait.push(f); if (OWN.size) f(); };
const base = (f) => new URL('../../art/crests/' + f, import.meta.url).href; // list.json is written by data/console/push.py
export async function loadCrests() {
  if (/\.github\.io$/.test(location.hostname)) return; let J = {}; try { const r = await fetch(base('list.json')); if (!r.ok) return; J = await r.json(); } catch (e) { return; } const L = J.crests || []; if (!L.length) return;
  await Promise.all(L.map(async (id) => { try { const im = new Image(); im.src = base(id + '.png'); await im.decode(); const k = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, q = 248 / Math.max(bw, bh), o = document.createElement('canvas'); o.width = o.height = 256; const t = o.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(c, x0, y0, bw, bh, 128 - bw * q / 2, 128 - bh * q / 2, bw * q, bh * q); id = id.toLowerCase(); SQ.set(id, o); OWN.set(id, o.toDataURL('image/png')); } catch (e) { /* a picture that cannot be read: the drawn one stays */ } }));
  const g = SHEET.getContext('2d'); g.imageSmoothingQuality = 'high'; [...SQ.keys()].sort().slice(0, 15).forEach((id, i) => { const n = i + 1; SLOT.set(id, n); g.drawImage(SQ.get(id), (n % 4) * 256 + 14, (n >> 2) * 256 + 14, 228, 228); });
  for (const t of TEAMS) if (SLOT.has(t.id)) { t.home.crest = t.away.crest = t.id; t.gk = { ...t.gk, crest: t.id }; }
  for (const id of J.cards || []) if (SQ.has((/^w([a-z]{3})\d+$/.exec(id) || [])[1])) CARDS.add(id); for (const f of wait) f();
}
