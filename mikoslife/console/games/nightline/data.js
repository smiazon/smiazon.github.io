// NIGHTLINE: static game data + save system
import { SHAPES } from './shapes.js';
import { LOOK0 } from './look.js';
export const SAVE_KEY = 'limitless.nightline.save' + (/[?&]test/.test(globalThis.location?.search || '') ? '.test' : '');

// stats: top (m/s), accel (m/s^2), grip (lateral), nitro (capacity/power), mass
// feel:  drive (front/rear/all), turn (how fast the nose answers), slide (how easily the tail lets go), hold (how long a slide carries)
// shape drives the procedural model
export const CARS = [
  { id: 'kestrel', name: 'Kestrel GT', cls: 'Street coupe', cyl: 6,
    stats: { top: 62, accel: 13.5, grip: 1.0, nitro: 1.0, mass: 1.0 },
    feel: { drive: 'rear', turn: 1.0, slide: 1.0, hold: 1.0, note: 'Even everywhere. Forgives you.' },
    shape: null },
  { id: 'vandal', name: 'Vandal R', cls: 'Muscle', cyl: 8,
    stats: { top: 66, accel: 16.5, grip: 0.82, nitro: 0.9, mass: 1.25 },
    feel: { drive: 'rear', turn: 0.82, slide: 1.55, hold: 1.25, note: 'Heavy, loud, always half sideways.' },
    shape: null },
  { id: 'mirage', name: 'Mirage S2', cls: 'Tuner', cyl: 4,
    stats: { top: 64, accel: 14.5, grip: 1.28, nitro: 1.35, mass: 0.9 },
    feel: { drive: 'front', turn: 1.12, slide: 0.7, hold: 0.75, note: 'Pushes wide on power. Lift and it bites.' },
    shape: null },
  { id: 'halcyon', name: 'Halcyon V12', cls: 'Exotic', cyl: 12,
    stats: { top: 75, accel: 15.5, grip: 1.08, nitro: 1.05, mass: 1.05 },
    feel: { drive: 'rear', turn: 1.25, slide: 1.15, hold: 0.9, note: 'Sharp nose, nervous tail, very fast.' },
    shape: null },
  { id: 'wraith', name: 'Wraith RS', cls: 'Hyper', cyl: 10,
    stats: { top: 83, accel: 18.5, grip: 1.18, nitro: 1.25, mass: 1.0 },
    feel: { drive: 'all', turn: 1.05, slide: 0.6, hold: 0.8, note: 'All four wheels pull. Hard to unsettle.' },
    shape: null },
];
for (const c of CARS) c.shape = SHAPES[c.id];
export const COP = { id: 'cop', name: 'Interceptor', cyl: 8,
  stats: { top: 66, accel: 17, grip: 1.2, nitro: 0.8, mass: 1.35 },
  feel: { drive: 'all', turn: 1.0, slide: 0.7, hold: 0.8 },
  shape: SHAPES.cop };

// the ten paints of older saves, so a car keeps its colour
const OLD_PAINTS = [['#1450ff', '#2a7bff'], ['#d8101c', '#ff2a3a'], ['#7ad11a', '#8cff2a'], ['#ff6a10', '#ff8a2a'], ['#6a1ad8', '#b03aff'], ['#e8ecf4', '#9ad8ff'], ['#2a2e36', '#00e5ff'], ['#ff2a9a', '#ff4ad0'], ['#d8a21a', '#ffd03a'], ['#0a0e1e', '#3a5aff'], ['#0f4a38', '#3affb0'], ['#f2a07a', '#ffc0a0']];
/** thirty paints: greys, then round the wheel from red to brown */
export const SWATCHES = ['#f2f2ee', '#c9ccd2', '#8a8f99', '#4a4e57', '#23262d', '#0b0c10', '#7a0d18', '#d8101c', '#ff3a2a', '#ff6a10', '#e8912a', '#ffc21a', '#e9d9a6', '#c8d82a', '#7ad11a', '#2a8a3a', '#0f4a38', '#1fa88c', '#8fd8e8', '#2a9ad8', '#1450ff', '#12236b', '#3a2a8a', '#6a1ad8', '#b06ae8', '#ff2a9a', '#f2a0b8', '#6b3a24', '#a8683a', '#f2a07a'];
export const LAMPS = [['Warm', '#ffe6bf'], ['White', '#fff4e0'], ['Cold', '#cfe2ff'], ['Yellow', '#ffcf3a'], ['Green', '#a8ffb0'], ['Violet', '#d8b0ff']];
export const HORNS = ['Two tone', 'Air horn', 'Old brass', 'Seven notes', 'Goose'];

// Every part gives something and takes something. `stock` is always free.
export const PARTS = {
  tyre: { name: 'Tyres', opts: [
    { id: 'stock', name: 'Road', up: 'Fine in anything', down: '' },
    { id: 'slick', name: 'Slicks', up: 'Most grip on a dry road', down: 'Very little in the rain' },
    { id: 'rain', name: 'Rain', up: 'Rain stops mattering', down: 'A touch less grip when dry' },
    { id: 'drift', name: 'Drift', up: 'Slides fill nitro much faster', down: 'Less grip everywhere' },
  ] },
  engine: { name: 'Engine', opts: [
    { id: 'stock', name: 'Standard', up: 'Balanced', down: '' },
    { id: 'low', name: 'Short gears', up: 'Leaves corners harder', down: 'Lower top speed' },
    { id: 'high', name: 'Long gears', up: 'Higher top speed', down: 'Slower to pick up' },
  ] },
  body: { name: 'Body', opts: [
    { id: 'stock', name: 'Standard', up: 'Balanced', down: '' },
    { id: 'light', name: 'Stripped', up: 'Quicker and sharper', down: 'Gets shoved around' },
    { id: 'heavy', name: 'Reinforced', up: 'Wins every shove', down: 'Slower to pick up' },
  ] },
  nitro: { name: 'Nitro', opts: [
    { id: 'stock', name: 'Standard', up: 'Balanced', down: '' },
    { id: 'long', name: 'Long burn', up: 'Lasts much longer', down: 'Softer push' },
    { id: 'shot', name: 'Big shot', up: 'Huge push', down: 'Gone in a blink' },
  ] },
};

export const TURFS = {
  mid:     { name: "Place d'Armes", crew: 'Static', boss: 'juno', color: '#8fd8ff' },
  harbor:  { name: 'Vieux-Port', crew: 'Dry Dock', boss: 'duke', color: '#ff9a4a' },
  neon:    { name: 'Bonsecours', crew: 'Afterburn', boss: 'kit', color: '#ff5ab0' },
  heights: { name: 'Récollets', crew: 'High Side', boss: 'ozzy', color: '#9dff7a' },
  express: { name: 'Cité-du-Havre', crew: 'Low Beam', boss: 'ines', color: '#b59aff' },
};
export const REP_CALL = 500; // the crew leader calls you out at this much reputation

export const RIVALS = {
  juno:  { name: 'Juno Reyes', short: 'Juno', car: 'mirage', paint: 5, skill: 0.92, aggro: 0.1, nitroLove: 0.5, line: -1.5, style: 'draft', turf: 'mid', tell: 'Sits in your slipstream, then goes',
    meet: 'Clean lines win races. Try to keep up.', again: 'You again. Good.', call: "Place d'Armes, tonight. Just us.", pass: 'Thanks for the tow.', passed: 'Fine. I like it back here.', win: 'Clean.', lose: 'That was a better line than mine.' },
  duke:  { name: 'Duke Marrow', short: 'Duke', car: 'vandal', paint: 1, skill: 0.88, aggro: 0.9, nitroLove: 0.4, line: 2.5, style: 'block', turf: 'harbor', tell: 'Blocks whichever side you pick',
    meet: 'I do not brake and I do not move over.', again: 'Back for more dents?', call: 'Come down to the quays. Bring something heavy.', pass: 'Mind the paint.', passed: 'Lucky gap.', win: 'Told you. I do not move over.', lose: 'You hit harder than you look.' },
  kit:   { name: 'Kit Vance', short: 'Kit', car: 'kestrel', paint: 2, skill: 0.9, aggro: 0.35, nitroLove: 1.0, line: 0.5, style: 'burn', turf: 'neon', tell: 'Burns nitro early, empty by the end',
    meet: 'Burn it all on the first straight.', again: 'Same plan as last time.', call: 'By the market. No saving any for later.', pass: 'Wheee.', passed: 'I will get it back. Probably.', win: 'Told you. Early.', lose: 'Ran dry again, did I.' },
  ozzy:  { name: 'Ozzy Lin', short: 'Ozzy', car: 'kestrel', paint: 3, skill: 0.86, aggro: 0.5, nitroLove: 0.6, line: -3, style: 'wild', turf: 'heights', tell: 'Brakes far too late, wide on exit',
    meet: 'Brakes are for parking.', again: 'My bumper is new. Be gentle.', call: 'Top of the Heights. Mind the drop.', pass: 'Coming through, sorry.', passed: 'Meant to do that.', win: 'Nobody more surprised than me.', lose: 'I had you until the wall.' },
  ines:  { name: 'Ines Low', short: 'Ines', car: 'halcyon', paint: 4, skill: 0.95, aggro: 0.2, nitroLove: 0.6, line: 1, style: 'dark', turf: 'express', tell: 'Fastest in a straight line, careful in corners',
    meet: 'You will hear me before you see me.', again: 'Still using your headlights, I see.', call: 'Out past the silos. Lights optional.', pass: 'Evening.', passed: 'Enjoy the corner.', win: 'It is only a straight line.', lose: 'You found the brakes. Well done.' },
  sable: { name: 'Sable', short: 'Sable', car: 'wraith', paint: 9, skill: 1.02, aggro: 0.45, nitroLove: 0.7, line: 0, style: 'mirror', turf: null, tell: 'Copies you, saves nitro for the end',
    meet: 'Win and the city is yours. Lose and walk home.', again: 'You came back. They usually do not.', call: 'All five. So now it is me. Midnight.', pass: 'There you are.', passed: 'Good. Again.', win: 'Walk home.', lose: 'It is yours. Drive it well.' },
  nils:  { name: 'Nils Arden', short: 'Nils', car: 'kestrel', skill: 0.9, aggro: 0.2, nitroLove: 0.5, line: 1, style: '', turf: null, tell: 'Never puts a wheel wrong, never surprises you',
    meet: 'Ice is only a road with an opinion.', again: 'The hill is still there. So am I.', pass: 'Excuse me.', passed: 'Tidy.', win: 'No surprises.', lose: 'That was a surprise.' },
  pia:   { name: 'Pia Quill', short: 'Pia', car: 'mirage', skill: 0.93, aggro: 0.4, nitroLove: 0.7, line: -1, style: 'draft', turf: null, tell: 'Fast in the wet',
    meet: 'These lanes are one car wide. Mine.', again: 'It is raining. Lovely.', pass: 'Too slow for the wet.', passed: 'Wait for the puddles.', win: 'Rain did half of it.', lose: 'You swim well.' },
  tomas: { name: 'Tomas Reed', short: 'Tomas', car: 'vandal', skill: 0.87, aggro: 0.7, nitroLove: 0.5, line: 2, style: 'block', turf: null, tell: 'Wide car, wider elbows',
    meet: 'You cannot see the corners. I know them.', again: 'Come to get lost again?', pass: 'Wide load.', passed: 'You found a gap in that?', win: 'Learn the walls first.', lose: 'You know my street now.' },
  wren:  { name: 'Wren Oakes', short: 'Wren', car: 'halcyon', skill: 0.94, aggro: 0.3, nitroLove: 0.6, line: 0, style: '', turf: null, tell: 'Quick through anything fast',
    meet: 'Nine metres up and no lights. Do not lift.', again: 'Still up here.', pass: 'Flat is flat.', passed: 'Brave.', win: 'You lifted.', lose: 'You did not lift.' },
  marlo: { name: 'Marlo Finch', short: 'Marlo', car: 'vandal', skill: 0.85, aggro: 0.5, nitroLove: 0.9, line: -2, style: 'wild', turf: null, tell: 'All throttle',
    meet: 'Six lanes and one pedal.', again: 'Fuelled up. You?', pass: 'More!', passed: 'Hey, that was my lane.', win: 'One pedal.', lose: 'All right, two pedals.' },
  odile: { name: 'Odile Bray', short: 'Odile', car: 'mirage', skill: 0.91, aggro: 0.35, nitroLove: 0.6, line: 1.5, style: '', turf: null, tell: 'Saves the tyres, then does not',
    meet: 'Go round the star sideways or not at all.', again: 'My tyres are warm already.', pass: 'With style, please.', passed: 'Oh, elegant.', win: 'That is how you go round.', lose: 'You had more style. Tonight.' },
};
Object.entries(RIVALS).forEach(([id, r]) => (r.id = id));
/** how each of them has done up the car */
export const RIVAL_LOOKS = {
  juno: { paint: '#f2f2ee', finish: 0, wrap: 7, wrapCol: '#2a9ad8', number: '11', numCol: '#12236b', wheel: 1, rimCol: '#f2f2ee', bumper: 1, skirt: 1, spoiler: 2, glow: '#2a9ad8', plate: 'STATIC' },
  duke: { paint: '#7a0d18', finish: 3, tone: 2, paint2: '#0b0c10', wheel: 5, rimCol: '#23262d', hood: 2, fender: 1, exhaust: 3, bumper: 1, number: '8', numStyle: 1, numCol: '#f2f2ee', plate: 'DRYDOCK' },
  kit: { paint: '#c8d82a', finish: 1, wrap: 9, wrapCol: '#ff2a9a', wheel: 6, rimCol: '#0b0c10', spoiler: 5, bumper: 3, skirt: 1, exhaust: 1, glow: '#ff2a9a', flames: '#ff2a9a', plate: 'BURN 1' },
  ozzy: { paint: '#ff6a10', finish: 0, wrap: 8, wrapCol: '#0b0c10', wheel: 2, rimCol: '#f2f2ee', bumper: 0, spoiler: 3, tone: 3, paint2: '#8a8f99', plate: 'WHOOPS' },
  ines: { paint: '#3a2a8a', finish: 2, wheel: 7, rimCol: '#23262d', tint: 3, spoiler: 1, bumper: 1, plate: 'LOW BM' },
  sable: { paint: '#0b0c10', finish: 4, wrap: 10, wrapCol: '#e8912a', wheel: 3, rimCol: '#0b0c10', calCol: '#e8912a', bumper: 2, skirt: 2, spoiler: 4, hood: 1, tint: 3, lamp: '#ffcf3a', plate: 'CROWN' },
  nils: { paint: '#c9ccd2', finish: 1, wrap: 1, wrapCol: '#12236b', number: '4', numStyle: 2, numCol: '#f2f2ee', wheel: 0, rimCol: '#c9ccd2', bumper: 1, spoiler: 1, plate: 'ARDEN' },
  pia: { paint: '#1fa88c', finish: 0, wrap: 3, wrapCol: '#f2f2ee', number: '27', numStyle: 1, numCol: '#f2f2ee', wheel: 4, rimCol: '#f2f2ee', bumper: 2, skirt: 1, spoiler: 4, plate: 'QUILL' },
  tomas: { paint: '#e9d9a6', finish: 3, wrap: 2, wrapCol: '#6b3a24', wheel: 2, rimCol: '#a8683a', hood: 1, bumper: 1, spoiler: 2, number: '52', numCol: '#6b3a24', plate: 'REED 52' },
  wren: { paint: '#2a8a3a', finish: 1, wrap: 6, wrapCol: '#c8d82a', wheel: 6, rimCol: '#e8912a', bumper: 2, skirt: 2, spoiler: 3, number: '66', numCol: '#f2f2ee', plate: 'OAKES' },
  marlo: { paint: '#ffc21a', finish: 0, tone: 3, paint2: '#0b0c10', wheel: 0, rimCol: '#0b0c10', hood: 2, exhaust: 3, bumper: 3, spoiler: 2, flames: '#ff8a2a', plate: 'FINCH' },
  odile: { paint: '#f2a0b8', finish: 2, wrap: 4, wrapCol: '#7a0d18', wheel: 3, rimCol: '#f2f2ee', bumper: 1, skirt: 1, spoiler: 3, number: '19', numCol: '#7a0d18', plate: 'BRAY' },
};
export const RIVAL_COLORS = { juno: '#8fd8ff', duke: '#ff9a4a', kit: '#ff7ac0', ozzy: '#9dff7a', ines: '#b59aff', sable: '#ffffff', nils: '#c9ccd2', pia: '#4fe0c0', tomas: '#e9d9a6', wren: '#7ae08a', marlo: '#ffd34a', odile: '#f7b8ca' };
export const GRID_ORDER = ['juno', 'wren', 'kit', 'nils', 'duke', 'pia', 'ines', 'ozzy', 'odile', 'tomas', 'marlo', 'sable'];
export const LEVELS = [{ name: 'Easy', pace: 0.86, band: 0.05 }, { name: 'Normal', pace: 0.93, band: 0.035 }, { name: 'Hard', pace: 0.99, band: 0.02 }, { name: 'Merciless', pace: 1.045, band: 0 }];
export const FIELDS = [4, 8, 12, 1]; // the last one is only you

// checkpoints are grid nodes [i, j] (world = i*80, j*80); j = -1 is the south highway
// start: node + heading ('N' = +z, 'S' = -z, 'E' = +x, 'W' = -x, 'NE' diag)
export const RACES = [
  { id: 'dock', name: 'Dockside Sprint', type: 'sprint', turf: 'harbor', tier: 0, host: 'juno', rivals: ['juno', 'ozzy'], winsNeeded: 0,
    start: { node: [9, 1], dir: 'N' }, cps: [[9, 4], [11, 6], [12, 9], [10, 11], [9, 12]], desc: 'Pick your own way up the harbor.' },
  { id: 'loop', name: 'City Hall Loop', type: 'circuit', turf: 'neon', tier: 1, laps: 2, host: 'kit', rivals: ['kit', 'duke', 'juno'], winsNeeded: 0,
    start: { node: [4, 4], dir: 'E' }, cps: [[8, 4], [8, 8], [4, 8], [4, 4]], desc: 'Two laps round the towers.' },
  { id: 'paper', name: 'Paper Route', type: 'sprint', turf: 'mid', tier: 0, host: 'juno', rivals: ['juno', 'kit'], winsNeeded: 0,
    start: { node: [3, 1], dir: 'N' }, cps: [[3, 4], [5, 3], [5, 1], [8, 1], [8, 4], [6, 5]], desc: 'Tight blocks. Every alley helps.' },
  { id: 'tunnel', name: 'Flat Out', type: 'sprint', turf: 'express', tier: 1, host: 'ines', rivals: ['ines', 'duke', 'ozzy'], winsNeeded: 0,
    start: { node: [0, 4], dir: 'S' }, cps: [[0, -1], [6, -1], [12, -1], [12, 3], [10, 5]], desc: 'Flat out under the orange lights.' },
  { id: 'hills', name: 'Brick by Brick', type: 'sprint', turf: 'heights', tier: 1, host: 'ozzy', rivals: ['ozzy', 'kit'], winsNeeded: 1,
    start: { node: [2, 6], dir: 'N' }, cps: [[2, 11], [4, 11], [4, 7], [0, 7], [0, 11]], desc: 'Over the crests at full speed.' },
  { id: 'cross', name: 'Crossfire', type: 'sprint', turf: 'mid', tier: 2, host: 'juno', rivals: ['juno', 'duke', 'kit'], winsNeeded: 2,
    start: { node: [1, 1], dir: 'NE' }, cps: [[3, 3], [6, 6], [9, 3], [12, 0], [12, 4]], desc: 'Both diagonals. Watch the cross traffic.' },
  { id: 'nightcap', name: 'Nightcap', type: 'circuit', turf: 'heights', tier: 2, laps: 2, host: 'ozzy', rivals: ['ozzy', 'juno', 'ines'], winsNeeded: 2,
    start: { node: [0, 8], dir: 'N' }, cps: [[0, 10], [3, 10], [3, 8], [0, 8]], desc: 'Two laps, four crests each.' },
  { id: 'yard', name: 'Round the Hangars', type: 'circuit', turf: 'harbor', tier: 2, laps: 3, host: 'duke', rivals: ['duke', 'ozzy', 'juno'], winsNeeded: 3,
    start: { node: [9, 2], dir: 'E' }, cps: [[12, 2], [12, 5], [9, 5], [9, 2]], desc: 'Three tight laps. Elbows out.' },
  { id: 'overtime', name: 'Overtime', type: 'sprint', turf: 'neon', tier: 2, host: 'kit', rivals: ['kit', 'ines', 'duke'], winsNeeded: 3,
    start: { node: [9, 9], dir: 'W' }, cps: [[7, 9], [7, 5], [5, 5], [5, 8], [9, 7]], desc: 'In and out of the towers.' },
  { id: 'ring', name: 'Once Round', type: 'trial', turf: 'express', tier: 2, laps: 1, host: null, rivals: [], winsNeeded: 4, target: 112, sky: 'dry',
    start: { node: [1, 0], dir: 'E' }, cps: [[6, 0], [12, 0], [12, 6], [12, 12], [6, 12], [0, 12], [0, 6], [0, 0]], desc: 'One lap of the city, alone, against the clock.' },
  // crew leaders, one on one
  { id: 'duel_juno', name: 'Juno, one on one', type: 'sprint', duel: 'juno', turf: 'mid', tier: 3, host: 'juno', rivals: ['juno'],
    start: { node: [1, 3], dir: 'E' }, cps: [[4, 3], [4, 0], [7, 0], [9, 2], [6, 3], [6, 1]], desc: 'She will use you as a windbreak. Do not let her.' },
  { id: 'duel_duke', name: 'Duke, one on one', type: 'sprint', duel: 'duke', turf: 'harbor', tier: 3, host: 'duke', rivals: ['duke'],
    start: { node: [10, 1], dir: 'N' }, cps: [[10, 4], [12, 6], [12, 9], [9, 9], [9, 12], [12, 12]], desc: 'He moves to block. Make him pick wrong.' },
  { id: 'duel_kit', name: 'Kit, one on one', type: 'circuit', laps: 2, duel: 'kit', turf: 'neon', tier: 3, host: 'kit', rivals: ['kit'],
    start: { node: [6, 4], dir: 'N' }, cps: [[6, 8], [8, 8], [8, 5], [6, 4]], desc: 'Let him go early. He runs dry.' },
  { id: 'duel_ozzy', name: 'Ozzy, one on one', type: 'sprint', duel: 'ozzy', turf: 'heights', tier: 3, host: 'ozzy', rivals: ['ozzy'],
    start: { node: [1, 7], dir: 'N' }, cps: [[1, 11], [4, 11], [4, 9], [0, 9], [0, 7], [4, 7]], desc: 'Stay inside when he runs wide.' },
  { id: 'duel_ines', name: 'Ines, one on one', type: 'sprint', duel: 'ines', turf: 'express', tier: 4, host: 'ines', rivals: ['ines'],
    start: { node: [6, 0], dir: 'E' }, cps: [[12, 0], [12, -1], [6, -1], [6, 0]], desc: 'She owns the straights. Take the corners.' },
  { id: 'crown', name: 'Midnight Crown', type: 'sprint', turf: null, tier: 4, host: 'sable', rivals: ['sable', 'duke', 'kit', 'juno', 'ines'], winsNeeded: 6,
    start: { node: [2, 12], dir: 'E' }, cps: [[3, 9], [6, 6], [6, 2], [6, -1], [12, -1], [12, 6], [9, 9], [12, 12]], desc: 'Across the whole city. The last one.' },
];

export const WEATHER = {
  dry:     { name: 'Dry', wet: 0.0, rain: 0, fog: 1.0 },
  drizzle: { name: 'Drizzle', wet: 0.5, rain: 0.35, fog: 1.12 },
  rain:    { name: 'Heavy rain', wet: 1.0, rain: 1, fog: 1.3 },
  fog:     { name: 'Fog', wet: 0.25, rain: 0, fog: 2.3 },
};
export const HOURS = ['dusk', 'midnight', 'late'];
export const HOUR_NAME = { dusk: 'dusk', midnight: 'midnight', late: 'small hours', dawn: 'first light' };
export const SKY_CHOICES = ['track', 'dry', 'drizzle', 'rain', 'fog'];

const DEFAULT = {
  v: 3, look: {}, times: {}, pick: { map: 'city', route: 0, rev: false, laps: 3, field: 1, level: 1, sky: 'track' }, busts: 0, wins: {}, best: {}, car: 'kestrel', paints: {}, totalWins: 0,
  cash: 0, rep: {}, parts: {}, setup: {}, cuts: {}, jumps: {}, met: {}, record: {}, losses: {}, taught: {}, called: {},
  tour: {}, moons: {}, ink: '', nights: 0, season: 1, dist: 0, escapes: 0, ended: false, legacyCrown: false,
  opts: { res: 2, scan: false, reflections: true, music: 0.55, sfx: 0.85, units: 'kmh', cam: 0, shake: true, blur: true, station: 0, ink: 0 },
};
const clone = (o) => JSON.parse(JSON.stringify(o));

/** Reads any earlier save shape and fills in what it did not have. Nothing the player earned is dropped. */
export function upgradeSave(s) {
  const d = clone(DEFAULT); if (!s || typeof s !== 'object') d.port = 1;
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s, opts: { ...d.opts, ...(s.opts || {}) } };
  for (const k of ['wins', 'best', 'paints', 'rep', 'parts', 'setup', 'cuts', 'jumps', 'met', 'record', 'losses', 'taught', 'called', 'look', 'times', 'tour', 'moons']) if (!out[k] || typeof out[k] !== 'object') out[k] = {};
  if (!(s.v >= 2)) { // first version: wins and times only
    const w = Object.keys(out.wins).length;
    out.v = 2;
    out.cash = w * 500;
    for (const r of RACES) if (out.wins[r.id] && r.turf) out.rep[r.turf] = (out.rep[r.turf] || 0) + 200;
    if (w >= 6) out.legacyCrown = true; // the final was already open, keep it open
    if (w > 0) out.taught = { done: true };
    out.opts.scan = false; if (out.opts.res === 1) out.opts.res = 2; // the old defaults; both are still in Options
  }
  if (!(s.v >= 3)) { // second version: a paint number and parts you paid for. The colour stays, the parts are free now
    out.v = 3; for (const [id, k] of Object.entries(out.paints)) { const p = OLD_PAINTS[k]; if (p) out.look[id] = { ...LOOK0, ...(out.look[id] || {}), paint: p[0], glow: p[1] }; }
  }
  if (!s.port) { out.best = {}; for (const k of Object.keys(out.cuts)) if (!k.startsWith('p.')) delete out.cuts[k]; for (const k of Object.keys(out.jumps)) if (!k.startsWith('p')) delete out.jumps[k]; } out.port = 1; // the streets changed: old times and old back roads belong to another city. Wins and rep stay
  out.pick = { ...d.pick, ...(out.pick && typeof out.pick === 'object' ? out.pick : {}) };
  if (!CARS.some((c) => c.id === out.car)) out.car = 'kestrel';
  return out;
}
/** what a car looks like: your own work on top of how it left the factory */
export const FACTORY = { kestrel: { paint: '#1450ff', glow: '' }, vandal: { paint: '#d8101c', wheel: 5, wrap: 1, wrapCol: '#f2f2ee' }, mirage: { paint: '#e9d9a6', wheel: 2 }, halcyon: { paint: '#ff6a10', wheel: 6, finish: 1 }, wraith: { paint: '#23262d', wheel: 7, finish: 3 } };
export const lookOf = (save, id) => ({ ...LOOK0, ...FACTORY[id], ...(save.look[id] || {}) });
export function loadSave() {
  try { return upgradeSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch (e) { return upgradeSave(null); }
}
/** while dev mode is on nothing is written */
export const hold = { on: false };
export function writeSave(s) {
  if (hold.on) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {}
}
