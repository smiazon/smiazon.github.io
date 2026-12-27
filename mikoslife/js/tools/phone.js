// ============================================================================
//  The smiphone as a thing in the bag (2026-12-13, the owner: inventory). The phone itself is the phone helper's (js/phone/phone.js):
//  this only opens and closes it from a pocket, loaded the first time it's asked for. If it isn't there, nothing happens.
// ============================================================================
import { register } from '../inventory.js';
let M = null, busy = false;
const load = () => M ? Promise.resolve(M) : import('../phone/phone.js').then(m => (M = m)).catch(() => null);
const isOpen = () => !!M && (M.isPhoneOpen ? M.isPhoneOpen() : !!(M.PH && M.PH.open));
function open(v) { if (busy) return; busy = true; load().then(m => { busy = false; if (!m) return; try {
  if (v) (m.openPhone || (() => m.toggle(true)))(); else (m.closePhone || (() => m.toggle(false)))(); } catch (e) {} }); }
/* (2026-12-14, the owner: "listening to music in the smiphone and then we change the tool it still plays"): its music counts as the phone in
   use, and putting the phone away (another tool, C, the bag) stops it */
const music = () => { const m = window.__mikoPhoneMedia; return !!(m && m.playing && m.playing()); };
const hush = () => { const m = window.__mikoPhoneMedia; if (music()) try { m.toggle(); } catch (e) {} };
register({ id: 'phone', name: 'Smiphone', takes: ['eyes', 'paws', 'music'],
  icon: '<path d="M15.2 9.6c0-2.6 1.7-4.3 4.3-4.3h9.2c2.6 0 4.3 1.7 4.3 4.3v28.9c0 2.6-1.7 4.3-4.3 4.3h-9.2c-2.6 0-4.3-1.7-4.3-4.3l-.1-29.8"/><path d="M21.4 9.2h5.3"/><path d="M18.6 13.8c3.7-.2 7.3.2 11 0l-.1 18.3c-3.6.2-7.2-.2-10.8 0l-.2-18.6"/><path d="M22.5 36.9Q22.7 36.3 23.2 36.1Q23.7 35.7 24.2 35.8Q24.8 35.9 25.2 36.3Q25.5 36.7 25.5 37.3Q25.5 37.9 25.1 38.3Q24.8 38.7 24.2 38.8Q23.6 38.9 23.2 38.5Q22.7 38.2 22.6 37.7Q22.4 37.1 22.6 36.6"/>',/* (drawn in ink, 2026-12-14) */
  active: () => isOpen() || music(), shown: isOpen, use: () => open(!isOpen()), stop: () => { if (isOpen()) open(false); hush(); } });
