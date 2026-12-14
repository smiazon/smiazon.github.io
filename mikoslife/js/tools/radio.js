// ============================================================================
//  The radio (2026-12-13, the owner: "radio becomes an item"). The boombox of radio.js as a thing in the bag: its pocket key opens the
//  dial (its own key, R by default, still does). Music only: it goes with the ball, the camera, the telescope, the laser.
// ============================================================================
import { register } from '../inventory.js';
import { toggleRadio, radioOn, radioOpen, tune, radioStation } from '../radio.js';
/* G: on (the station she had, else the first: its name on the chip) or off. (2026-12-14, the owner: "none of the items work": G only opened
   the dial, and with no station kept nothing played.) The dial stays on its own key (R) */
let last = 0;
function use() { if (radioOn()) { last = radioStation(); if (radioOpen()) toggleRadio(false); tune(0); } else tune(last || radioStation() || 1); }
register({ id: 'radio', name: 'Radio', takes: ['music'],
  icon: '<rect x="5" y="16" width="38" height="24" rx="4"/><circle cx="15" cy="29" r="6"/><circle cx="33" cy="29" r="6"/><path d="M20 21h8M14 16l4-7h12l4 7"/><path d="M38 12l-6 4"/>',
  owned: () => !document.body.classList.contains('ob-noradio') && document.body.classList.contains('playing'),
  active: () => radioOn(), use, stop: () => { if (radioOn()) last = radioStation(); if (radioOpen()) toggleRadio(false); tune(0); } });
