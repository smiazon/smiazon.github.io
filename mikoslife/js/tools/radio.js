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
/* (2026-12-26: out of the pocket it plays at once, and the dial shows for a few seconds: 1 2 3 change the station while it does) */
/* (2026-12-14, the owner: "the radio is with R": G is the radio's key) a tap of G on or off; G held, the dial opens on the stations, playing */
function use() { if (!INV.useDown) { const on = radioOn(); flip(); if (!on) toggleRadio(true, 5000); return; } clearTimeout(hT); hT = setTimeout(() => { hT = 0; if (!radioOn()) tune(last || radioStation() || 1); toggleRadio(true); }, 450); }
const up = () => { if (!hT) return; clearTimeout(hT); hT = 0; flip(); };
register({ id: 'radio', name: 'Radio', takes: ['music'],
  icon: '<path d="M5.6 19.6c0-2 1.3-3.3 3.3-3.3h30.3c2 0 3.2 1.3 3.2 3.3v16.9c0 2-1.2 3.3-3.2 3.3H8.9c-2 0-3.3-1.3-3.3-3.3l-.1-17.6"/><path d="M11.5 24.6Q13.3 23.2 15.6 23.7Q17.9 23.7 19.4 25.4Q20.9 27.1 20.9 29.4Q20.8 31.7 19.0 33.2Q17.7 35.0 15.4 35.2Q13.1 35.3 11.3 33.9Q9.5 32.4 9.5 30.1Q8.8 27.9 10.1 26.0Q11.4 24.1 13.7 23.6"/><path d="M33.0 23.6Q35.3 23.4 36.9 25.1Q38.7 26.5 39.0 28.8Q39.1 31.1 37.5 32.8Q36.2 34.7 33.9 34.9Q31.7 35.5 29.7 34.3Q27.8 33.0 27.5 30.7Q26.7 28.5 28.0 26.6Q28.9 24.5 31.1 23.6Q33.3 23.0 35.3 24.1"/><path d="M20.2 21.6h7.8"/><path d="M14 16.2l4-6.9h12.1l4 6.9"/><path d="M38.2 11.8l-6.1 4.2"/>',/* (drawn in ink, 2026-12-14) */
  owned: () => !document.body.classList.contains('ob-noradio') && document.body.classList.contains('playing'),
  active: () => radioOn(), shown: () => radioOn(), use, up, stop: () => { if (radioOn()) last = radioStation(); if (radioOpen()) toggleRadio(false); tune(0); } });
