// ============================================================================
//  Who draws the town (2026-12-29, the owner: human vision has the drawn people, a dog's own eyes have the felt pen). With Characters on Auto the set
//  follows the glasses: none on, the felt pen; any pair on, the drawn ones. A film holds a set of its own while it runs (holdPeople).
// ============================================================================
import { S, STYLES } from './core.js';
import { PMODE, peopleNow } from './chars2d.js';

const START = STYLES.findIndex(q => /^NO GLASSES/.test(q.name));/* (not from glasses.js: brought in this early it turns the order of the loading round) */
const see = () => { PMODE.bare = S.pal === START; peopleNow(); };
addEventListener('miko-skin', see);/* (glasses.js wear: also the pair a save comes back with) */
export function holdPeople(id) { PMODE.hold = id || null; PMODE.bare = S.pal === START; return peopleNow(); }
