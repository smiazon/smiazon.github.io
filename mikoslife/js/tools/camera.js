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
  icon: '<rect x="7" y="13" width="34" height="26" rx="5"/><path d="M7 21h34"/><circle cx="26" cy="29" r="6.5"/><circle cx="26" cy="29" r="2.2"/><rect x="11" y="15.5" width="7" height="3" rx="1"/><path d="M13 35h6"/><path d="M15 39v3h18v-3"/>',
  owned: camOwned, active: camActive,
  onGive: () => { if (!camOwned() && window.__mikoCam) window.__mikoCam.take(); },
  draw: () => { IC.snapKey = keyLabel(keyOf('tooluse')); mine(); raise(); },/* (in hand: raised; G snaps, 2026-12-13, the owner) */
  use: () => { IC.snapKey = keyLabel(keyOf('tooluse')); mine();
    if (!camActive()) { raise(); return; } if ((IC.st === 'aim' || IC.st === 'print') && window.__mikoCam) window.__mikoCam.snap(); else if (IC.st !== 'raise') lower(); },/* (still coming up: G waits for it) */
  stop: () => lower() });
