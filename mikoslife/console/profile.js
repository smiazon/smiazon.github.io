// LIMITLESS — the console's own memory: trophies, themes, powered-on time, play time, afterglow.
// Offline only: everything lives in localStorage on this machine.

const KEY = 'limitless.console.profile';

// Every trophy is a real object on a shelf in the Trophy Room.
// shape: the object the room builds for it; tier: bronze | silver | gold | platinum; secret: hidden until earned.
export const TROPHIES = [
  // the console itself
  { id: 'first-light', name: 'First Light', desc: 'Power on the console for the first time.', tier: 'bronze', shape: 'band' },
  { id: 'named', name: 'Yours Now', desc: 'Give the console a name of its own.', tier: 'bronze', shape: 'plaque' },
  { id: 'lamplight', name: 'Lamplight', desc: 'Turn the lights off and leave the band glowing.', tier: 'bronze', shape: 'moon' },
  { id: 'warm-machine', name: 'Warm Machine', desc: 'Keep the console powered on for an hour in total.', tier: 'silver', shape: 'flame' },
  { id: 'dreamer', name: 'Dreamer', desc: 'Watch the screensaver for five minutes.', tier: 'silver', shape: 'orb' },
  { id: 'whole-shelf', name: 'Whole Shelf', desc: 'Start every game on the shelf.', tier: 'gold', shape: 'disc' },
  { id: 'old-friends', name: 'Old Friends', desc: 'Keep the console powered on for ten hours in total.', tier: 'gold', shape: 'star' },
  { id: 'patience', name: 'Patience', desc: 'Leave the console alone until the band unrolls.', tier: 'gold', shape: 'band-open', secret: true },
  { id: 'three-thirty-three', name: '3:33', desc: 'Power on at exactly 3:33.', tier: 'gold', shape: 'clock', secret: true },
  // KILLCAM
  { id: 'killcam-rolling', name: 'Rolling', desc: 'Start KILLCAM.', tier: 'bronze', shape: 'lens', game: 'killcam' },
  { id: 'killcam-cut', name: "Director's Cut", desc: 'Spend thirty minutes in KILLCAM.', tier: 'silver', shape: 'reel', game: 'killcam' },
  // DEAD SHIFT
  { id: 'deadshift-shift', name: 'End of Shift', desc: 'Land the final kill of a round in DEAD SHIFT.', tier: 'bronze', shape: 'hand', game: 'deadshift' },
  { id: 'deadshift-crowd', name: 'Crowd Control', desc: 'Drop a crowd with one shot in DEAD SHIFT.', tier: 'silver', shape: 'skull', game: 'deadshift' },
  { id: 'deadshift-graveyard', name: 'Graveyard Shift', desc: 'Finish round 10 in DEAD SHIFT.', tier: 'gold', shape: 'tombstone', game: 'deadshift' },
  // NIGHTLINE
  { id: 'nightline-wreck', name: 'Totaled', desc: 'Wreck a car hard in NIGHTLINE.', tier: 'bronze', shape: 'wheel', game: 'nightline' },
  { id: 'nightline-air', name: 'Airborne', desc: 'Catch real air in NIGHTLINE.', tier: 'silver', shape: 'wing', game: 'nightline' },
  { id: 'nightline-win', name: 'Photo Finish', desc: 'Win a race in NIGHTLINE.', tier: 'gold', shape: 'car', game: 'nightline' },
  // BANQUITAS
  { id: 'banquitas-goal', name: 'Back of the Net', desc: 'Score a goal in BANQUITAS.', tier: 'bronze', shape: 'ball', game: 'banquitas' },
  { id: 'banquitas-skill', name: 'Showboat', desc: 'Score off a skill move in BANQUITAS.', tier: 'silver', shape: 'boot', game: 'banquitas' },
  // MARROW SPRING
  { id: 'marrow-drop', name: 'Bone Drop', desc: 'Fall a very long way in MARROW SPRING.', tier: 'bronze', shape: 'bone', game: 'marrow' },
  { id: 'marrow-echo', name: 'Caught by Yourself', desc: 'Get saved by your own echo in MARROW SPRING.', tier: 'silver', shape: 'crystal', game: 'marrow' },
  { id: 'marrow-summit', name: 'Summit', desc: 'Reach the top in MARROW SPRING.', tier: 'gold', shape: 'peak', game: 'marrow' },
  // SILO 5
  { id: 'silo5-lost', name: 'Swallowed', desc: "Don't make it out of SILO 5.", tier: 'bronze', shape: 'lantern', game: 'silo5' },
  { id: 'silo5-escape', name: 'Daylight', desc: 'Escape SILO 5.', tier: 'gold', shape: 'rose', game: 'silo5' },
  { id: 'mabel-end', name: 'The Last Page', desc: 'Finish the story in MABEL.', tier: 'silver', shape: 'rose', game: 'mabel' },
  { id: 'mabel-all', name: 'Every Way It Goes', desc: 'See all five endings in MABEL.', tier: 'gold', shape: 'leaf', game: 'mabel' },
  { id: 'code-hello', name: 'Hello, World', desc: 'Finish your first quest in CODESCAPE.', tier: 'bronze', shape: 'disc', game: 'codescape' },
  { id: 'code-exotic', name: 'Rare Type', desc: 'Open an exotic in CODESCAPE.', tier: 'silver', shape: 'crystal', game: 'codescape' },
  { id: 'code-raid', name: 'Collected', desc: 'Beat the Garbage Collector in CODESCAPE.', tier: 'gold', shape: 'crown', game: 'codescape' },
  { id: 'lite-tour', name: 'Everybody Home', desc: "Bring everyone home in MIKO'S LIFE LITE.", tier: 'silver', shape: 'bone', game: 'lite' },
  { id: 'glass-first', name: 'Still in One Piece', desc: 'Finish a course in QUICKGLASS.', tier: 'bronze', shape: 'disc', game: 'quickglass' },
  { id: 'glass-surf', name: 'Handmade', desc: 'Finish a surf course in QUICKGLASS.', tier: 'silver', shape: 'crystal', game: 'quickglass' },
  { id: 'glass-top', name: 'Flawless', desc: 'Get the top mark on a course in QUICKGLASS.', tier: 'gold', shape: 'crown', game: 'quickglass' },
  // everything
  { id: 'platinum', name: 'Limitless', desc: 'Earn every other trophy.', tier: 'platinum', shape: 'crown' },
];

// Big moments that games report (every KILLCAM replay posts its title to the console) → trophies.
const MOMENTS = [
  { game: 'quickglass', title: /^(COURSE DONE|TOP MARK)/, trophy: 'glass-first' },
  { game: 'quickglass', title: /^SURFED/, trophy: 'glass-surf' },
  { game: 'quickglass', title: /^TOP MARK/, trophy: 'glass-top' },
  { game: 'mabel', title: /^THE END/, trophy: 'mabel-end' },
  { game: 'mabel', title: /^ALL ENDINGS/, trophy: 'mabel-all' },
  { game: 'codescape', title: /^HELLO WORLD/, trophy: 'code-hello' },
  { game: 'codescape', title: /^(EXOTIC|UNREAL)/, trophy: 'code-exotic' },
  { game: 'codescape', title: /^GARBAGE OUT/, trophy: 'code-raid' },
  { game: 'lite', title: /^TOGETHER/, trophy: 'lite-tour' },
  { game: 'deadshift', title: /^KILLCAM$/, sub: /ROUND \d+ FINAL KILL/, trophy: 'deadshift-shift' },
  { game: 'deadshift', title: /^KILLCAM$/, sub: /ROUND (\d+) FINAL KILL/, min: 10, trophy: 'deadshift-graveyard' },
  { game: 'deadshift', title: /^KILLCAM$/, sub: /ONE SHOT/, trophy: 'deadshift-crowd' },
  { game: 'nightline', title: /^WRECKED/, trophy: 'nightline-wreck' },
  { game: 'nightline', title: /^AIRTIME/, trophy: 'nightline-air' },
  { game: 'nightline', title: /^(PHOTO FINISH|WIN$)/, trophy: 'nightline-win' },
  { game: 'banquitas', title: /^GOAL REPLAY/, trophy: 'banquitas-goal' },
  { game: 'banquitas', title: /^SKILL REPLAY/, trophy: 'banquitas-goal' },
  { game: 'banquitas', title: /^SKILL REPLAY/, trophy: 'banquitas-skill' },
  { game: 'marrow', title: /^BONE DROP/, trophy: 'marrow-drop' },
  { game: 'marrow', title: /^ECHO SAVE/, trophy: 'marrow-echo' },
  { game: 'marrow', title: /^SUMMIT/, trophy: 'marrow-summit' },
  { game: 'silo5', title: /DIDN.T MAKE IT/, trophy: 'silo5-lost' },
  { game: 'silo5', title: /^ESCAPED/, trophy: 'silo5-escape' },
];

// Menu themes are never bought: each one is unlocked by something done in a game.
// sky: the colour overhead, the colour at the horizon, and the light that runs round the band. tint: the theme as one colour, for its pop-up.
export const THEMES = [
  { id: 'overcast', name: 'Overcast', tint: [1, 1, 1], sky: [[0.020, 0.028, 0.042], [0.150, 0.196, 0.250], [1, 0.90, 0.76]] },
  { id: 'gilded', name: 'Gilded', tint: [1.12, 0.88, 0.5], unlock: 'mabel-end', was: 'hearthmoor-boss', sky: [[0.040, 0.028, 0.016], [0.300, 0.205, 0.090], [1, 0.80, 0.42]] },
  { id: 'ember', name: 'Ember', tint: [1.1, 0.56, 0.5], unlock: 'silo5-escape', sky: [[0.044, 0.016, 0.018], [0.320, 0.108, 0.080], [1, 0.60, 0.40]] },
  { id: 'neon', name: 'Neon rain', tint: [0.58, 0.86, 1.15], unlock: 'nightline-win', sky: [[0.012, 0.030, 0.056], [0.060, 0.215, 0.315], [0.46, 0.90, 1]] },
  { id: 'moss', name: 'Moss', tint: [0.72, 1.02, 0.7], unlock: 'marrow-summit', sky: [[0.016, 0.034, 0.024], [0.105, 0.220, 0.140], [0.86, 1, 0.68]] },
  { id: 'dusk', name: 'Dusk pitch', tint: [1.1, 0.74, 0.82], unlock: 'banquitas-skill', sky: [[0.046, 0.024, 0.056], [0.310, 0.140, 0.200], [1, 0.70, 0.62]] },
  { id: 'ash', name: 'Ash', tint: [0.95, 0.88, 0.8], unlock: 'deadshift-graveyard', sky: [[0.032, 0.029, 0.026], [0.205, 0.182, 0.155], [0.96, 0.88, 0.76]] },
  { id: 'signal', name: 'Signal', tint: [1.08, 0.62, 0.98], unlock: 'killcam-cut', sky: [[0.036, 0.016, 0.058], [0.235, 0.100, 0.300], [1, 0.60, 0.92]] },
  { id: 'nocturne', name: 'Nocturne', tint: [0.56, 0.62, 1.05], unlock: 'three-thirty-three', sky: [[0.012, 0.014, 0.050], [0.082, 0.096, 0.295], [0.74, 0.78, 1]] },
];

function fresh() {
  return { name: 'LIMITLESS', poweredMs: 0, firstBoot: Date.now(), playMs: {}, launches: {}, trophies: {}, theme: 'overcast', afterglow: null, last: null };
}
export const profile = (() => {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return fresh(); }
})();
export function saveProfile() { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch (e) { /* storage full: keep going */ } }

export const trophy = (id) => TROPHIES.find((t) => t.id === id);
export const earned = (id) => profile.trophies[id] || null;

/** Award a trophy. Returns the trophies newly earned (the platinum can come with it), or [] if already had. */
export function award(id) {
  if (!trophy(id) || profile.trophies[id]) return [];
  const now = Date.now(), out = [trophy(id)];
  profile.trophies[id] = now;
  if (!profile.trophies.platinum && TROPHIES.every((t) => t.id === 'platinum' || profile.trophies[t.id])) { profile.trophies.platinum = now; out.push(trophy('platinum')); }
  saveProfile();
  return out;
}

/** Trophy ids that a game's KILLCAM moment earns. */
export function momentTrophies(game, title = '', subtitle = '') {
  return MOMENTS.filter((m) => {
    if (m.game !== game || !m.title.test(title)) return false;
    if (!m.sub) return true;
    const hit = subtitle.match(m.sub);
    return !!hit && (m.min === undefined || Number(hit[1]) >= m.min);
  }).map((m) => m.trophy);
}

export const themeUnlocked = (th) => !th.unlock || !!profile.trophies[th.unlock] || !!(th.was && profile.trophies[th.was]);
export const currentTheme = () => THEMES.find((t) => t.id === profile.theme && themeUnlocked(t)) || THEMES[0];
/** Themes a trophy unlocks (to announce them). */
export const themesFor = (id) => THEMES.filter((t) => t.unlock === id);

/** The game to offer first: the last one played, or on an older profile the one started most. */
export function lastGame(ids) {
  if (ids.includes(profile.last)) return profile.last;
  const best = [...ids].sort((a, b) => (profile.launches[b] || 0) - (profile.launches[a] || 0))[0];
  return profile.launches[best] ? best : null;
}

export function fmtDuration(ms) {
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
}
