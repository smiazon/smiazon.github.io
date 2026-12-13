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
register({ id: 'phone', name: 'Smiphone', takes: ['eyes', 'paws'],
  icon: '<rect x="14" y="5" width="20" height="38" rx="5"/><path d="M21 9h6"/><circle cx="24" cy="37" r="1.6"/><path d="M18 14h12v18H18z"/>',
  active: isOpen, use: () => open(!isOpen()), stop: () => { if (isOpen()) open(false); } });
