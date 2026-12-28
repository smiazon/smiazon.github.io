// The four sides of the Old Port Animal League, the clubs the other cards come from, and what a shirt is made of.
// kit: c1 the shirt, c2 the pattern, pattern (see PATTERNS), shorts, socks, num the numbers, trim collar and cuffs
import { CLASSICS, WORLD } from './world.js';
export const LEAGUE = [
  { id: 'qua', field: 'port', name: 'Quayside Athletic', short: 'QUA', say: 'Quayside', ground: 'The Ferry Terminal', stand: '#27457a', form: '4-3-3', style: 'wide', motto: 'Tide comes in', crest: 'anchor',
    home: { c1: '#1d3566', c2: '#f3efe2', pattern: 'sash', shorts: '#f3efe2', socks: '#1d3566', num: '#f3efe2', trim: '#f3efe2' }, away: { c1: '#f3efe2', c2: '#e0a82e', pattern: 'sleeves', shorts: '#1d3566', socks: '#f3efe2', num: '#1d3566', trim: '#1d3566' }, gk: { c1: '#e0a82e', c2: '#e0a82e', pattern: 'plain', shorts: '#22242e', socks: '#e0a82e', num: '#22242e', trim: '#22242e' } },
  { id: 'sil', field: 'silos', name: 'Silo Five', short: 'SIL', say: 'Silo Five', ground: 'The Grain Yard', stand: '#7c4a36', form: '4-4-2', style: 'direct', motto: 'Built of concrete', crest: 'silo',
    home: { c1: '#e2632c', c2: '#26262c', pattern: 'centre', shorts: '#26262c', socks: '#26262c', num: '#26262c', trim: '#26262c' }, away: { c1: '#b9b5ac', c2: '#8d897f', pattern: 'thin', shorts: '#8d897f', socks: '#b9b5ac', num: '#26262c', trim: '#e2632c' }, gk: { c1: '#6a8f3c', c2: '#6a8f3c', pattern: 'plain', shorts: '#26262c', socks: '#6a8f3c', num: '#f3efe2', trim: '#26262c' } },
  { id: 'bon', field: 'port', name: 'Bonsecours Market', short: 'BON', say: 'Bonsecours', ground: 'The Dome', stand: '#8c2434', form: '4-4-2', style: 'patient', motto: 'Fresh every day', crest: 'dome',
    home: { c1: '#f4f0e6', c2: '#b8253a', pattern: 'stripes', shorts: '#b8253a', socks: '#f4f0e6', num: '#1f1c22', trim: '#b8253a' }, away: { c1: '#3f8f7c', c2: '#f4f0e6', pattern: 'chevron', shorts: '#2b6a5c', socks: '#3f8f7c', num: '#f4f0e6', trim: '#f4f0e6' }, gk: { c1: '#4a4658', c2: '#4a4658', pattern: 'plain', shorts: '#4a4658', socks: '#4a4658', num: '#f4f0e6', trim: '#e0a82e' } },
  { id: 'can', field: 'port', name: 'Canal Rovers', short: 'CAN', say: 'Canal Rovers', ground: 'The Lock', stand: '#1f6e66', form: '4-4-2', style: 'press', motto: 'Never still water', crest: 'lock',
    home: { c1: '#17807a', c2: '#f2d23c', pattern: 'hoops', shorts: '#12333a', socks: '#17807a', num: '#ffffff', trim: '#f2d23c' }, away: { c1: '#f2d23c', c2: '#12333a', pattern: 'halves', shorts: '#12333a', socks: '#f2d23c', num: '#ffffff', trim: '#12333a' }, gk: { c1: '#c8508a', c2: '#c8508a', pattern: 'plain', shorts: '#12333a', socks: '#c8508a', num: '#ffffff', trim: '#12333a' } },
];
const K = (c1, c2, pattern, shorts, num, trim) => ({ c1, c2, pattern, shorts, socks: c1, num, trim });
/** the three leagues of the kick off screen. A league without teams is not shown */
export const LEAGUES = [{ id: 'port', name: 'Old Port League', teams: LEAGUE }, { id: 'classics', name: 'Classics', teams: CLASSICS }, { id: 'world', name: 'International', teams: WORLD }].filter((l) => l.teams.length);
export const TEAMS = LEAGUES.flatMap((l) => l.teams);
export const teamOf = (id) => TEAMS.find((t) => t.id === id), leagueOf = (id) => LEAGUES.find((l) => l.teams.some((t) => t.id === id)) || LEAGUES[0];
export const CLUBS = {
  ...Object.fromEntries(TEAMS.map((t) => [t.id, { name: t.name, short: t.short, kit: t.home }])),
  par: { name: 'Park Avenue', short: 'PAR', kit: K('#3b6b3a', '#f4f0e6', 'halves', '#f4f0e6', '#f0c030', '#f4f0e6') }, mil: { name: 'Mile End Bakers', short: 'MIL', kit: K('#d8b06a', '#5a3a26', 'thin', '#5a3a26', '#3a2418', '#5a3a26') },
  pla: { name: 'Plateau Stairs', short: 'PLA', kit: K('#5a3f8c', '#f4f0e6', 'sash', '#f4f0e6', '#f4f0e6', '#f0c8e0') }, gri: { name: 'Griffintown Works', short: 'GRI', kit: K('#3a3e48', '#e0a030', 'sleeves', '#3a3e48', '#e0a030', '#e0a030') },
  sth: { name: 'Saint Henri Trains', short: 'STH', kit: K('#2f6fb0', '#ffffff', 'hoops', '#1f2a44', '#ffd23c', '#ffffff') }, ver: { name: 'Verdun Beach', short: 'VER', kit: K('#f0d9a0', '#e0705a', 'chevron', '#e0705a', '#a03c30', '#e0705a') },
  hoc: { name: 'Hochelaga Boilers', short: 'HOC', kit: K('#1f1d24', '#c8303a', 'stripes', '#1f1d24', '#ffffff', '#c8303a') }, leg: { name: 'The Old Days', short: 'OLD', kit: K('#f4ecd4', '#1f3a5c', 'plain', '#1f3a5c', '#1f3a5c', '#1f3a5c') },
};
/** what Miko wears on her card: emerald and gold */
export const ROYAL = { c1: '#5a2590', c2: '#e2ab34', pattern: 'sash', shorts: '#f8f2e2', socks: '#5a2590', num: '#f8f2e2', trim: '#e2ab34' };
export const QUARTERS = ['Old Port', 'Griffintown', 'Saint Henri', 'Verdun', 'Mile End', 'Plateau', 'Hochelaga', 'The Island'];
export const FAMILY = { hoof: 'Hooves', paw: 'Paws', wing: 'Wings', wet: 'Water', small: 'Small', climb: 'Climbers' };
export const FAMOF = { horse: 'hoof', moose: 'hoof', bull: 'hoof', goat: 'hoof', sheep: 'hoof', pig: 'hoof', elephant: 'hoof', giraffe: 'hoof', pug: 'paw', fox: 'paw', bear: 'paw', lynx: 'paw', cat: 'paw', wolf: 'paw', heron: 'wing', pigeon: 'wing', owl: 'wing', crow: 'wing', pelican: 'wing', goose: 'wing', otter: 'wet', seal: 'wet', frog: 'wet', beaver: 'wet', turtle: 'wet', croc: 'wet', sturgeon: 'wet', hippo: 'wet', raccoon: 'small', rat: 'small', skunk: 'small', hare: 'small', porcupine: 'small' };
export const SWATCH = ['#f4f0e6', '#b9b5ac', '#6c6a72', '#26262c', '#b8253a', '#e2632c', '#e0a82e', '#f2d23c', '#a8c84a', '#3f8f4c', '#17807a', '#58b4d8', '#2f6fb0', '#1d3566', '#5a3f8c', '#c8508a', '#f0b8c8', '#7a4a30'];
/** two shirts too close to tell apart: true */
const lum = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export function clash(a, b) { const p = lum(a.c1), q = lum(b.c1); return Math.hypot((p[0] - q[0]) * 0.6, (p[1] - q[1]) * 0.9, (p[2] - q[2]) * 0.5) < 62; }
