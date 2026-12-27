/* What plays while a game shows its title, its pause or its last score (2026-12-26, the owner: "all games should have sound effects and music for the main menu"): a short
   loop of its own for every game on the old console, written here for the synth (sfx.js), each with its own key, pace and voices. A game not named here gets 'any' */
const N = -1;
export const TITLES = {
  /* the Old Port, small: the same slow evening as the game */
  mini: { bpm: 78, swing: .2, vol: .5, lp: 2600, chords: [[43, 58, 62, 65, 69], [48, 57, 62, 64, 67], [41, 57, 60, 64, 67], [46, 57, 61, 65, 68]], bass: 'x.....x.........', bassV: .09, arp: 'x..x..x..x..x...', arpV: .02, lead: [N, N, 3, N, N, 2, N, N, 4, N, N, N, 2, N, N, N], leadV: .03, pad: .008 },
  /* boards on concrete: a lazy break and a walking bass */
  skate: { bpm: 92, swing: .24, vol: .55, lp: 3000, chords: [[45, 57, 60, 64, 67], [45, 57, 60, 64, 67], [50, 57, 60, 65, 69], [40, 56, 59, 62, 64]], bass: 'x..x..x...x.x...', bassV: .12, arp: '....x.......x...', arpV: .022, lead: [2, N, N, 3, N, N, 1, N, N, N, 0, N, N, N, N, N], leadV: .03, pad: .004, drums: { k: 'x.....x..x......', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' } },
  /* three in the morning, snow: bells and almost nothing under them */
  plow: { bpm: 66, swing: 0, vol: .5, lp: 3800, chords: [[40, 59, 64, 67, 71], [45, 57, 60, 64, 71], [36, 55, 60, 64, 71], [43, 55, 59, 62, 69]], bass: 'x...............', bassV: .06, arp: 'x...x...x...x...', arpV: .02, arpType: 'sine', lead: [4, N, N, N, N, N, 3, N, N, N, 2, N, N, N, N, N], leadV: .026, pad: .009 },
  /* flour in the air: a bouncy two, major all the way */
  bagel: { bpm: 112, swing: .18, vol: .5, lp: 3400, chords: [[41, 57, 60, 65], [46, 58, 62, 65], [41, 57, 60, 65], [36, 55, 58, 64]], bass: 'x...x...x...x...', bassV: .1, arp: '..x...x...x...x.', arpV: .034, lead: [0, N, 1, N, 2, N, N, 3, N, 2, N, N, 1, N, N, N], leadV: .032, pad: 0, drums: { k: 'x.......x.......', s: '', h: '..x...x...x...x.' } },
  /* under the city: one note humming, another answering down the tunnel */
  metro: { bpm: 74, swing: 0, vol: .5, lp: 1500, chords: [[37, 49, 56, 61], [37, 49, 56, 63], [33, 49, 57, 61], [35, 47, 54, 63]], bass: 'x.......x.......', bassV: .1, arp: 'x.....x.....x...', arpV: .018, arpType: 'sine', lead: [N, N, N, N, 3, N, N, N, N, N, N, N, N, 2, N, N], leadV: .024, pad: .016 },
  /* the snack bar's radio at closing time */
  poutine: { bpm: 126, swing: .14, vol: .48, lp: 3200, chords: [[43, 59, 62, 67], [43, 59, 62, 65], [48, 60, 64, 67], [50, 57, 60, 66]], bass: 'x..x..x.x..x..x.', bassV: .09, arp: 'x.x.x.x.x.x.x.x.', arpV: .018, lead: [2, 2, N, 1, N, 2, N, N, 3, N, 2, N, 1, N, N, N], leadV: .03, pad: 0, drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.' } },
  /* the jungle on a chip */
  dash: { bpm: 138, swing: .1, vol: .44, lp: 4200, rec: false, chords: [[48, 60, 64, 67], [41, 57, 60, 65], [43, 59, 62, 67], [48, 60, 64, 72]], bass: 'x.x...x.x.x...x.', bassV: .08, arp: 'xxx.xxx.xxx.xxx.', arpV: .016, arpType: 'square', lead: [0, N, 2, N, 3, N, 2, N, 1, N, 2, N, 0, N, N, N], leadV: .024, pad: 0, drums: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' } },
  /* a snake charmer who only has a square wave */
  snake: { bpm: 104, swing: 0, vol: .44, lp: 2800, rec: false, chords: [[40, 52, 56, 59], [41, 53, 57, 60], [40, 52, 56, 59], [38, 50, 53, 57]], bass: 'x..x..x.x..x..x.', bassV: .08, arp: '', arpV: 0, lead: [0, N, 1, 0, 2, N, 1, N, 3, N, 2, 1, 0, N, N, N], leadV: .03, pad: .004, drums: { k: 'x.....x...x.....', s: '', h: 'x...x...x...x...' } },
  /* two notes, left and right, as the ball goes */
  pong: { bpm: 96, swing: 0, vol: .42, lp: 2400, rec: false, chords: [[45, 57, 64, 69], [45, 57, 64, 67], [41, 57, 60, 65], [43, 55, 62, 67]], bass: 'x.......x.......', bassV: .07, arp: 'x...x...x...x...', arpV: .03, arpType: 'square', lead: [N, N, 3, N, N, N, 1, N, N, N, 2, N, N, N, 1, N], leadV: .024, pad: 0 },
  /* Montréal in concrete boxes: slow, open fifths */
  habitat: { bpm: 64, swing: .08, vol: .52, lp: 2400, chords: [[43, 55, 62, 66, 69], [40, 55, 59, 62, 66], [36, 55, 59, 64, 66], [38, 54, 57, 62, 64]], bass: 'x.........x.....', bassV: .05, arp: 'x..x..x..x..x..x', arpV: .016, arpType: 'sine', lead: [N, N, N, N, N, N, 3, N, N, 4, N, N, N, N, 2, N], leadV: .02, pad: .013 },
  /* a cheerful little march */
  makko: { bpm: 118, swing: .16, vol: .42, lp: 3400, rec: false, chords: [[43, 59, 62, 67], [40, 55, 59, 64], [48, 60, 64, 67], [38, 57, 60, 66]], bass: 'x...x...x...x.x.', bassV: .09, arp: '..x...x...x...x.', arpV: .026, lead: [2, N, 1, 2, 3, N, N, N, 2, N, 1, N, 0, N, N, N], leadV: .03, pad: 0, drums: { k: 'x...x...x...x...', s: '....x.......x.x.', h: '..x...x...x...x.' } },
  /* the back room, one lamp over the table */
  pool: { bpm: 72, swing: .28, vol: .55, lp: 2200, chords: [[46, 56, 60, 63, 67], [51, 58, 61, 65, 67], [41, 57, 60, 63, 66], [46, 56, 61, 65, 68]], bass: 'x.....x.....x..x', bassV: .11, arp: '...x......x.....', arpV: .02, lead: [N, N, N, 4, N, 3, N, N, 2, N, N, N, N, N, 1, N], leadV: .026, pad: .009, drums: { k: '', s: '', h: 'x...x..xx...x..x' } },
  /* the elevator, empty since the nineties: hardly music */
  silo: { bpm: 48, swing: 0, vol: .55, lp: 900, rec: false, chords: [[29, 41, 48, 53], [29, 41, 48, 54], [28, 40, 47, 53], [29, 41, 48, 53]], bass: 'x...............', bassV: .12, arp: '', arpV: 0, lead: [N, N, N, N, N, N, N, N, N, N, 3, N, N, N, N, N], leadV: .014, pad: .022 },
  any: { bpm: 88, swing: .12, vol: .48, lp: 2800, chords: [[45, 57, 60, 64, 67], [41, 57, 60, 64, 69], [48, 60, 64, 67, 71], [43, 55, 59, 62, 69]], bass: 'x.......x.....x.', bassV: .08, arp: 'x..x..x...x..x..', arpV: .02, lead: [N, N, 2, N, N, N, 3, N, N, N, 1, N, N, N, N, N], leadV: .028, pad: .009 },
};
export const titleSong = id => TITLES[id] || TITLES.any;
