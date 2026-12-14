// ============================================================================
//  The radio (2026-12-13, the owner: "radio becomes an item"). The boombox of radio.js as a thing in the bag: in hand, G turns it on or
//  off, G held opens the dial (2026-12-14). Its old key (R) still opens the dial, taught nowhere. Music only: it goes with the ball, the camera, the telescope, the frisbee.
// ============================================================================
import { register, INV } from '../inventory.js';
import { toggleRadio, radioOn, radioOpen, tune, radioStation } from '../radio.js';
/* G: on (the station she had, else the first: its name on the chip) or off. (2026-12-14, the owner: "none of the items work": G only opened
   the dial, and with no station kept nothing played.) The dial stays on its own key (R) */
let last = 0, hT = 0;
function flip() { if (radioOn()) { last = radioStation(); if (radioOpen()) toggleRadio(false); tune(0); } else tune(last || radioStation() || 1); }
/* (2026-12-14, the owner: "the radio is with R": G is the radio's key) a tap of G on or off; G held, the dial opens on the stations, playing */
function use() { if (!INV.useDown) return flip(); clearTimeout(hT); hT = setTimeout(() => { hT = 0; if (!radioOn()) tune(last || radioStation() || 1); toggleRadio(true); }, 450); }
const up = () => { if (!hT) return; clearTimeout(hT); hT = 0; flip(); };
register({ id: 'radio', name: 'Radio', takes: ['music'],
  icon: '<rect x="5" y="16" width="38" height="24" rx="4"/><circle cx="15" cy="29" r="6"/><circle cx="33" cy="29" r="6"/><path d="M20 21h8M14 16l4-7h12l4 7"/><path d="M38 12l-6 4"/>',
  owned: () => !document.body.classList.contains('ob-noradio') && document.body.classList.contains('playing'),
  active: () => radioOn(), use, up, stop: () => { if (radioOn()) last = radioStation(); if (radioOpen()) toggleRadio(false); tune(0); } });
