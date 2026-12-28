// The places that keep everything about themselves in one file: map_<id>.js. This is the only door into the game, nothing else has to know them.
// A place is { layout, press, look, sky, floor(x, o), dress: { far(o), near(o) }, sound }. The first six read as in arenas.js, comic.js, places.js and towns.js.
// sound(ac, out, band) starts the air of the place and returns { stop() }. ac is the running AudioContext, out is where to plug in.
import { PRESS } from './comic.js';
import { LOOKS, SKIES, FLOORS, DRESS } from './places.js';
import chernobyl from './map_chernobyl.js';
import catacombs from './map_catacombs.js';
import walled from './map_walled.js';
import area51 from './map_area51.js';
import oldport from './map_oldport.js';
export const NIGHTS = { chernobyl, catacombs, walled, area51, oldport };
export const NIGHT_LAYOUTS = {};
for (const [id, m] of Object.entries(NIGHTS)) { PRESS[id] = m.press; LOOKS[id] = m.look; SKIES[id] = m.sky; if (m.floor) FLOORS[id] = m.floor; DRESS[id] = m.dress; NIGHT_LAYOUTS[id] = m.layout; }
