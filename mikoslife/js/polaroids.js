/* The three of them, one polaroid a place (2026-12-26, the owner's story brief: the memory flash, the Map Scrapbook, "the polaroid credits"). The picture is taken from the
   memory itself the moment it flashes (story.js), through whatever glasses Miko has on, and kept small in its own key. A place found before that has the one that came with
   the game (assets/polaroids) */
import { onWipe } from './save.js';
const KEY = 'miko.polaroids', PX = 300; let P = {};
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && typeof s === 'object') P = s; } catch (e) {}
onWipe.push(() => { P = {}; try { localStorage.removeItem(KEY); } catch (e) {} });
export const polaroid = id => (P[id] && P[id].img) || `assets/polaroids/${id}.jpg`;
export const polaroidOwn = id => !!P[id];
/* the middle of the frame, square; a little more light than the scene had, as the film gives */
export function takePolaroid(id, src) { try { const s = Math.min(src.width, src.height) * 0.86, c = document.createElement('canvas'); c.width = c.height = PX; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.filter = 'brightness(1.12) contrast(.96) saturate(1.05)';
    g.drawImage(src, (src.width - s) / 2, (src.height - s) / 2 , s, s, 0, 0, PX, PX); g.filter = 'none'; const r = g.createRadialGradient(PX / 2, PX / 2, PX * 0.3, PX / 2, PX / 2, PX * 0.75); r.addColorStop(0, 'rgba(255,236,200,.08)'); r.addColorStop(1, 'rgba(60,30,20,.28)'); g.fillStyle = r; g.fillRect(0, 0, PX, PX);
    P[id] = { t: Date.now(), img: c.toDataURL('image/jpeg', 0.74) }; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {/* (no room left: it stays for this sitting, the game's own one after) */} return c; } catch (e) { console.warn('[polaroid]', e); return null; } }
