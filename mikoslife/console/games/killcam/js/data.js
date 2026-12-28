// KILLCAM: every table worth tuning. Yards, weapons, tapes, the other names on the board, and the first-minute hints.

export const MAPS = [
  { id: 'starry', name: 'Starry Yard', side: 'A', hue: 225 },
  { id: 'crosswalk', name: 'Crosswalk', side: 'B', hue: 345 },
  { id: 'sunflower', name: 'Sunflower Pit', side: 'C', hue: 75 },
  { id: 'tide', name: 'Low Tide', side: 'D', hue: 20 },
  { id: 'snow', name: 'Snow Day', side: 'E', hue: 265 },
  // snipers. The ones marked off were put away on 2026-12-28, when the owner named the ones to keep
  { id: 'wash', off: 1, name: 'Wash Day', set: 'snipers', hue: 55 },
  { id: 'lock', off: 1, name: 'Lock Nine', set: 'snipers', hue: 145 },
  { id: 'depot', off: 1, name: 'Last Train', set: 'snipers', hue: 185 },
  { id: 'kilns', off: 1, name: 'Twin Kilns', set: 'snipers', hue: 12 },
  { id: 'dive', off: 1, name: 'High Dive', set: 'snipers', hue: 195 },
  { id: 'whale', off: 1, name: 'Whale Hall', set: 'snipers', hue: 38 },
  { id: 'jacques', name: 'Place Jacques-Cartier', set: 'snipers', hue: 220 },
  { id: 'oldport', name: 'La Commune', set: 'snipers', hue: 230 },
  { id: 'clock', name: 'Clock Tower Quay', set: 'snipers', hue: 170 },
  { id: 'silo', name: 'Silo No 5', set: 'snipers', hue: 285 },
  { id: 'flat', name: '650 Wellington', set: 'snipers', hue: 32 },
  { id: 'chernobyl', name: 'Chernobyl', set: 'snipers', hue: 150 },
  { id: 'catacombs', name: 'Catacombs', set: 'snipers', hue: 40 },
  { id: 'walled', name: 'Walled City', set: 'snipers', hue: 330 },
  { id: 'area51', name: 'Area 51', set: 'snipers', hue: 250 },
  // free skate
  { id: 'pool', name: 'Dry Pool', set: 'skate', hue: 200 },
  { id: 'ring', name: 'Under the Ring', set: 'skate', hue: 310 },
  { id: 'plaza', name: 'Court Square', set: 'skate', hue: 30 },
  { id: 'lot', name: 'Your park', set: 'own', hue: 220 },
];
export const mapOf = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
export const setOf = (s) => MAPS.filter((m) => (m.set || 'trick') === s && !m.off); // off: put away, still there if you want it back

// The other names on a session's board. Pace is points per minute, roughly.
export const BOTS = [
  { tag: 'INK', name: 'starrynite', lvl: 70 },
  { tag: 'MXT', name: 'toast.at.dawn', lvl: 70 },
  { tag: 'RGB', name: 'quickscope.qtpie', lvl: 63 },
  { tag: 'NWS', name: 'zebra.stripes', lvl: 70 },
  { tag: 'B4D', name: 'kickflip.kafka', lvl: 52 },
  { tag: 'INK', name: 'seed.money', lvl: 70 },
  { tag: '', name: 'noscope.nan', lvl: 47 },
  { tag: 'MXT', name: 'side.b', lvl: 61 },
  { tag: 'RGB', name: 'kickdrum.kid', lvl: 22 },
  { tag: '', name: 'late.nocturne', lvl: 35 },
  { tag: 'B4D', name: 'ollie.northside', lvl: 5 },
];

export const MIXTAPES = [
  { id: 'sideA', name: 'Side A', slots: ['mural', 'needle', 'rose'] },
  { id: 'bside', name: 'B-side', slots: ['paperplane', 'hummingbird', 'vinyl'] },
  { id: 'demo', name: 'Demo tape', slots: ['mural', 'needle', 'vinyl'] },
  { id: 'hidden', name: 'Hidden track', slots: ['echo', 'hummingbird', 'rose'], need: 10 },
  { id: 'own', name: 'Your own', slots: null, need: 15 },
];

// kind: hitscan (a rifle) or projectile. Every rifle bullet flies flat for 40 m, then drops and drifts.
export const WEAPONS = {
  mural: { name: 'Mural .50', kind: 'hitscan', sniper: true, mag: 5, cycle: 0.85, reload: 1.6, zoom: 24, spread: 4.5, color: '#e9c46a', note: 'Heavy bolt. The steadiest glass.' },
  paperplane: { name: 'Paper Plane', kind: 'hitscan', sniper: true, mag: 6, cycle: 0.55, reload: 1.2, zoom: 34, spread: 3.2, color: '#f4f1ea', note: 'Folds fast. Tight from the hip.' },
  echo: { name: 'Echo .30', kind: 'hitscan', sniper: true, mag: 4, cycle: 0.8, reload: 1.7, zoom: 28, spread: 3.6, color: '#e2a848', banks: 2, note: 'Bounces twice, off anything.' },
  needle: { name: 'Pin Drop', kind: 'projectile', mag: 6, cycle: 0.3, reload: 1.35, speed: 95, gravity: 3, spread: 0, color: '#f1ead9', bounces: 2, semi: true, zoom: 0.86, note: 'Tag pistol. One hit turns them red, walls or not, for three seconds.' },
  hummingbird: { name: 'Hummingbird', kind: 'projectile', mag: 8, cycle: 0.16, reload: 1.1, speed: 70, gravity: 6, spread: 0.6, color: '#7bdff2', note: 'Tag darts. Hold to keep firing.' },
  rose: { name: 'Rose', kind: 'projectile', mag: 2, cycle: 0.35, reload: 0, recharge: 2.6, speed: 34, gravity: 14, spread: 0, color: '#ef476f', thrown: true, note: 'Throwing knife. Arcs, so aim high.' },
  vinyl: { name: 'Vinyl', kind: 'projectile', mag: 1, cycle: 0.4, reload: 0, recharge: 2.2, speed: 30, gravity: 2, spread: 0, color: '#111', thrown: true, bounces: 2, note: 'Bounces twice and keeps going.' },
};

export const BOT_CHAT = ['clean', 'who is that', 'clip it', 'run it back', 'that spin was rude', 'the whole yard felt that', 'ok painter', 'save that one', 'again, slower'];

// First hints. One at a time; each goes away for good when you do the move.
export const TRACKS = [
  { id: 'kill', hint: 'Look near a Watcher, press [E]', pad: 'Look near a Watcher, press [RB]' },
  { id: 'jump', hint: '[Space] to jump', pad: '[A] to jump' },
  { id: 'double', hint: '[Space] again in the air', pad: '[A] again in the air' },
  { id: 'scope', hint: 'Hold [right mouse] to aim, [left mouse] to fire', pad: 'Hold [LT] to aim, [RT] to fire' },
  { id: 'trick', hint: 'Jump, spin half a turn, then press [E]', pad: 'Jump, spin half a turn, then press [RB]' },
  { id: 'flip', hint: 'High in the air, [C] to flip', pad: 'High in the air, [B] to flip' },
  { id: 'board', hint: 'Run, then [Shift] to roll', pad: 'Run, then [X] to roll' },
  { id: 'ollie', hint: 'On the board, [Shift] to ollie', pad: 'On the board, [X] to ollie' },
  { id: 'kickflip', hint: '[Shift] twice for a kickflip', pad: '[X] twice for a kickflip' },
  { id: 'launch', hint: 'In the air on the board, [Space] to kick out', pad: 'In the air on the board, [A] to kick out' },
  { id: 'slide', hint: 'Run, then [C] to slide', pad: 'Run, then [B] to slide' },
  { id: 'wall', hint: 'Jump at a wall and hold [W] to run it', pad: 'Jump at a wall and push forward to run it' },
  { id: 'grab', hint: 'Jump at a ledge and hold [W] to grab it', pad: 'Jump at a ledge and push forward to grab it' },
  { id: 'swap', hint: '[1] [2] [3] or [Q] to swap', pad: '[LB] to swap' },
  { id: 'five', hint: 'Five in six seconds earns a killcam', pad: 'Five in six seconds earns a killcam' },
];
