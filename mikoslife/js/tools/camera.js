// ============================================================================
//  The polaroid (2026-12-13, the owner: "change the camera to a polaroid film camera"). The instant camera of instantcam.js as a tool in
//  the bag: its pocket key raises it, then snaps (and once a print is out, snaps the next). The print slides out of the slot blank, a dark
//  grey-blue, and the picture rises through it over a few seconds, in its white polaroid frame (instantcam.js CSS).
//  A pack holds 10: a little counter in the camera's orange window counts them down. A new pack each morning (the game's day,
//  daytime.js), and at home there are always more by the desk: walking into the flat fills it. Out of film, the shutter only clicks.
//  Every print is kept in the photo store (photos.js, IndexedDB) for the phone's Photos app, as well as in the album (progress.js).
//  Owned as before (the desk in the flat), or given by a quest: give() takes it off the desk for her.
// ============================================================================
import { register, give, INV, saveInv } from '../inventory.js';
import { S } from '../core.js';
import { CLK } from '../daytime.js';
import { camOwned, camActive, raise, lower, IC } from '../instantcam.js';
import { savePhoto } from './photos.js';
import { keyOf, keyLabel } from '../controls.js';

const PACK = 10;
function refill() { if (INV.film === PACK && INV.filmDay === CLK.day) return; INV.film = PACK; INV.filmDay = CLK.day; saveInv(); }
let wasIn = !!S.indoor;
setInterval(() => { if (INV.filmDay !== CLK.day && document.body.classList.contains('playing')) refill();/* (a new day: a new pack) */
  if (!!S.indoor !== wasIn) { wasIn = !!S.indoor; if (wasIn && INV.film < PACK) refill(); } }, 1000);/* (home: the packs by the desk) */
IC.canSnap = () => INV.film > 0;
IC.onPrint = (c, where) => { INV.film = Math.max(0, INV.film - 1); saveInv(); IC.film && IC.film(document.querySelector('#icam .icam-film')); savePhoto(c, { where, w: c.width }); };
IC.film = el => { if (!el) return; const t = String(INV.film); if (el.textContent !== t) el.textContent = t; el.title = INV.film ? '' : 'Out of film'; };
setInterval(() => { if (camActive()) IC.film(document.querySelector('#icam .icam-film')); }, 400);
addEventListener('miko-camera', () => give('camera'));/* (taken from the desk: into the bag, a free pocket) */
/* in the bag but still on the desk (the dev's every tool, a quest's give before the flat was built): taken now, or raise() refuses it
   (2026-12-14, the owner: "none of the items work": the polaroid never came up) */
const mine = () => { if (!camOwned() && window.__mikoCam) window.__mikoCam.take(); };
register({ id: 'camera', name: 'Polaroid', takes: ['eyes', 'paws'],
  icon: '<path d="M7.6 16c0-1.8 1.1-2.9 2.9-2.9h27.2c1.8 0 2.8 1.1 2.8 2.9v20.3c0 1.8-1.1 2.9-2.9 2.9H10.4c-1.8 0-2.9-1.1-2.9-2.9L7.4 15"/><path d="M7.8 21.3c11-.3 21.6.2 33-.2"/><path d="M26.5 35.6Q24.0 36.1 22.0 34.6Q20.0 33.0 19.6 30.5Q19.2 28.0 20.8 26.0Q21.9 23.7 24.4 23.0Q26.8 22.5 29.1 23.7Q31.3 24.9 31.9 27.4Q33.0 29.7 32.0 32.0Q30.9 34.3 28.6 35.3Q26.3 36.4 24.0 35.3"/><path d="M24.9 31.2Q24.2 30.8 23.9 30.0Q23.7 29.3 24.1 28.6Q24.4 27.8 25.1 27.5Q25.8 27.1 26.6 27.3Q27.4 27.6 27.7 28.3Q28.2 28.9 28.1 29.7Q28.0 30.5 27.4 31.1Q26.8 31.5 26.0 31.4Q25.2 31.5 24.6 30.9"/><path d="M11.4 16.9h6.4"/><path d="M12.8 35.3h6.2"/>',/* (drawn in ink, 2026-12-14) */
  owned: camOwned, active: camActive,
  onGive: () => { if (!camOwned() && window.__mikoCam) window.__mikoCam.take(); },
  draw: () => { IC.snapKey = keyLabel(keyOf('tooluse')); mine(); raise(); },/* (in hand: raised; G snaps, 2026-12-13, the owner) */
  use: () => { IC.snapKey = keyLabel(keyOf('tooluse')); mine();
    if (!camActive()) { raise(); return; } if ((IC.st === 'aim' || IC.st === 'print') && window.__mikoCam) window.__mikoCam.snap(); else if (IC.st !== 'raise') lower(); },/* (still coming up: G waits for it) */
  stop: () => lower() });
