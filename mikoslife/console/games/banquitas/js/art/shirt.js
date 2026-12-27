// The little picture of a player in the shirt he has on right now: home, away, a third one, the keeper's, or the shirt of your own club.
// When that is the shirt he was painted in, the saved picture is used. Any other is painted once and kept.
import { bustImage } from './solid.js';
import { SQ, CARDS } from './crests.js';
import { pic, clubKit } from '../ui/kit.js';
import * as ART from './icons.js';
const made = new Map(), K = ['c1', 'c2', 'pattern', 'shorts', 'num', 'trim'], hash = (p) => [...p.name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0;
const usual = (p, kit) => { if (p.magic) return false; const c = clubKit(p); return K.every((k) => c[k] === kit[k]) && !(kit.crest && SQ.has(kit.crest) && !CARDS.has(p.id)); };
const src = (p, kit, num) => { const k = p.id + '|' + num + '|' + K.map((x) => kit[x]).join() + '|' + (kit.crest || ''); let s = made.get(k); if (!s) { const h = hash(p); s = bustImage(p.look, kit, num, 192, ART.ICON_LOOKS?.[p.sp]?.pose || { face: p.magic ? 0 : h % 5, yaw: p.magic ? 0.42 : 0.34 + (h >> 4) % 5 * 0.05, roll: p.magic ? 0 : ((h >> 8) % 5 - 2) * 0.02, mood: 'calm' }).toDataURL('image/webp', 0.86); made.set(k, s); if (made.size > 160) made.delete(made.keys().next().value); } return s; };
/** m: somebody on the pitch, or {p, kit, num} */
export const face = (m) => { try { return usual(m.p, m.kit) ? pic(m.p) : `<img class="face" src="${src(m.p, m.kit, m.num)}" alt="" draggable="false">`; } catch (e) { return pic(m.p); } };
