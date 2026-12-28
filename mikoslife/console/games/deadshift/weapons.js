// DEAD SHIFT — weapon definitions, procedural viewmodels, and the gunplay engine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ps2, edges } from './ps2.js';
import { pen } from './textures.js';
import { MODELS, shots } from './guns.js';

const D2R = Math.PI / 180;

// ------------------------------------------------------------------ definitions
export const WEAPONS = {
  kestrel: {
    name: 'Kestrel', up: 'Gyrfalcon', cls: 'PISTOL', auto: false, rpm: 480, dmg: 45, head: 3, mag: 8, reserve: 80, reload: 1.5, reloadEmpty: 1.8,
    spreadHip: 2.4, spreadAds: 0.35, recoil: { pitch: 1.6, yaw: 0.5, kick: 0.06, rot: 0.14 }, ads: 0.16, zoom: 1.15, move: 1.0,
    upg: { dmg: 140, mag: 12, reserve: 120, splash: { r: 2.4, dmg: 220 } },
    sound: { crack: 0.12, body: 0.18, hi: 3800, lo: 500, thump: 160, vol: 0.55, mech: true },
    hands: 'pistol',
  },
  stryzh: {
    name: 'Bobbin', up: 'Double Bobbin', cls: 'SMG', auto: true, rpm: 820, dmg: 52, head: 2.6, mag: 30, reserve: 150, reload: 2.1, reloadEmpty: 2.5,
    spreadHip: 3.2, spreadAds: 0.9, recoil: { pitch: 0.75, yaw: 0.55, kick: 0.025, rot: 0.05 }, ads: 0.2, zoom: 1.25, move: 1.0,
    upg: { dmg: 130, mag: 45, reserve: 270 }, cost: 1000,
    sound: { crack: 0.07, body: 0.12, hi: 3200, lo: 420, thump: 130, vol: 0.45, mech: false },
  },
  elkhorn: {
    name: 'Elkhorn', up: 'Twelve Point', cls: 'RIFLE', auto: false, rpm: 520, dmg: 120, head: 4, mag: 8, reserve: 104, reload: 2.1, reloadEmpty: 2.5, pen: 2,
    spreadHip: 3.6, spreadAds: 0.12, recoil: { pitch: 2.6, yaw: 0.7, kick: 0.07, rot: 0.12 }, ads: 0.26, zoom: 1.45, move: 0.95,
    upg: { dmg: 300, mag: 15, reserve: 180, auto: true, rpm: 600 }, cost: 500,
    sound: { crack: 0.14, body: 0.3, hi: 2600, lo: 330, thump: 95, vol: 0.75, mech: true },
  },
  hound: {
    name: 'Old Hound', up: 'Hound of the House', cls: 'SHOTGUN', auto: false, rpm: 72, dmg: 60, head: 1.6, pellets: 8, mag: 6, reserve: 54, reload: 0.45, shells: true,
    spreadHip: 5.5, spreadAds: 3.6, recoil: { pitch: 5, yaw: 1.4, kick: 0.13, rot: 0.3 }, ads: 0.22, zoom: 1.1, move: 0.97,
    upg: { dmg: 140, mag: 10, reserve: 90, pellets: 10 }, cost: 1500,
    sound: { crack: 0.12, body: 0.45, hi: 1800, lo: 260, thump: 70, vol: 1.0, mech: false },
  },
  falchion: {
    name: 'Clockwinder', up: 'Midnight Clock', cls: 'RIFLE', auto: true, rpm: 650, dmg: 85, head: 3, mag: 30, reserve: 210, reload: 2.3, reloadEmpty: 2.8, pen: 1,
    spreadHip: 3.4, spreadAds: 0.45, recoil: { pitch: 1.05, yaw: 0.6, kick: 0.035, rot: 0.06 }, ads: 0.24, zoom: 1.35, move: 0.96,
    upg: { dmg: 190, mag: 45, reserve: 360 }, cost: 1800,
    sound: { crack: 0.09, body: 0.2, hi: 2900, lo: 380, thump: 110, vol: 0.6, mech: false },
  },
  brakk: {
    name: 'Street Organ', up: 'Cathedral Organ', cls: 'LMG', auto: true, rpm: 620, dmg: 115, head: 2.5, mag: 100, reserve: 400, reload: 4.4, pen: 2,
    spreadHip: 4.5, spreadAds: 0.8, recoil: { pitch: 1.0, yaw: 0.9, kick: 0.03, rot: 0.05 }, ads: 0.4, zoom: 1.3, move: 0.85,
    upg: { dmg: 230, mag: 125, reserve: 500 },
    sound: { crack: 0.1, body: 0.26, hi: 2400, lo: 300, thump: 85, vol: 0.75, mech: false },
  },
  kovac: {
    name: 'Coffee Mill', up: 'Black Coffee', cls: 'PISTOL', auto: false, rpm: 210, dmg: 320, head: 3, mag: 6, reserve: 60, reload: 2.4, pen: 3,
    spreadHip: 2.0, spreadAds: 0.2, recoil: { pitch: 6, yaw: 1.5, kick: 0.1, rot: 0.4 }, ads: 0.2, zoom: 1.2, move: 1.0,
    upg: { dmg: 800, mag: 8, reserve: 96 },
    sound: { crack: 0.18, body: 0.45, hi: 2200, lo: 260, thump: 70, vol: 1.0, mech: true },
    hands: 'pistol',
  },
  bastion: {
    name: 'Kettle', up: 'Kettle Boiling Over', cls: 'LAUNCHER', auto: false, rpm: 60, dmg: 0, head: 1, mag: 1, reserve: 20, reload: 1.7, proj: { speed: 32, r: 5, dmg: 700 },
    spreadHip: 1.0, spreadAds: 0.2, recoil: { pitch: 4, yaw: 1, kick: 0.12, rot: 0.25 }, ads: 0.25, zoom: 1.15, move: 0.95,
    upg: { mag: 3, reserve: 40, proj: { speed: 38, r: 6, dmg: 1600 } },
    sound: { crack: 0.08, body: 0.3, hi: 900, lo: 200, thump: 60, vol: 0.8, mech: false },
  },
  ondulator: {
    name: 'Ondulator', up: 'Ondulator Zenith', cls: 'WONDER', auto: false, rpm: 55, dmg: 99999, head: 1, mag: 3, reserve: 9, reload: 3.0, chain: 10,
    spreadHip: 0.5, spreadAds: 0.1, recoil: { pitch: 3, yaw: 0.5, kick: 0.1, rot: 0.2 }, ads: 0.3, zoom: 1.1, move: 0.95,
    upg: { mag: 6, reserve: 18, chain: 24 },
    sound: { crack: 0.2, body: 0.4, hi: 5000, lo: 600, thump: 100, vol: 0.7, zap: true },
  },
};
WEAPONS.riveter = {
  name: 'Riveter', up: 'Riveter Six', cls: 'TOOL', auto: true, rpm: 330, dmg: 95, head: 2.4, mag: 24, reserve: 168, reload: 2.4, reloadEmpty: 2.8, ric: 1, pen: 1,
  spreadHip: 2.6, spreadAds: 0.6, recoil: { pitch: 1.1, yaw: 0.35, kick: 0.05, rot: 0.07 }, ads: 0.26, zoom: 1.2, move: 0.94,
  upg: { dmg: 230, mag: 36, reserve: 288, ric: 3 }, cost: 1400,
  sound: { crack: 0.05, body: 0.14, hi: 4200, lo: 700, thump: 190, vol: 0.55, mech: true },
};
// six that came later, made of things nobody was using
WEAPONS.lampiste = { name: 'Lamplighter', up: 'Sunrise', cls: 'FLAME', auto: true, rpm: 540, dmg: 46, head: 1.2, pellets: 3, mag: 60, reserve: 240, reload: 2.6, range: 9.5, burn: 1, pen: 2,
  spreadHip: 5, spreadAds: 3, recoil: { pitch: 0.18, yaw: 0.3, kick: 0.008, rot: 0.01 }, ads: 0.24, zoom: 1.1, move: 0.95, upg: { dmg: 120, mag: 90, reserve: 450, range: 12 }, cost: 2000, sound: { crack: 0.14, body: 0.2, hi: 900, lo: 420, thump: 60, vol: 0.34 } };
WEAPONS.moth = { name: 'Moth Lamp', up: 'Moth Mother', cls: 'WONDER', auto: false, rpm: 110, dmg: 0, head: 1, mag: 8, reserve: 40, reload: 2.8, proj: { kind: 'moth', n: 3, speed: 8.5, r: 2.3, dmg: 620 },
  spreadHip: 7, spreadAds: 4, recoil: { pitch: 1.2, yaw: 0.6, kick: 0.04, rot: 0.08 }, ads: 0.28, zoom: 1.1, move: 0.96, upg: { mag: 12, reserve: 72, proj: { kind: 'moth', n: 5, speed: 11, r: 2.8, dmg: 1700 } }, sound: { crack: 0.05, body: 0.22, hi: 5200, lo: 240, thump: 300, vol: 0.32, soft: true } };
WEAPONS.fiddle = { name: 'Needle Fiddle', up: 'Fiddle in D', cls: 'BOW', auto: false, rpm: 74, dmg: 520, head: 3.2, mag: 5, reserve: 60, reload: 2.2, pen: 5,
  spreadHip: 1.8, spreadAds: 0.05, recoil: { pitch: 1.4, yaw: 0.6, kick: 0.05, rot: 0.1 }, ads: 0.26, zoom: 1.5, move: 1.0, upg: { dmg: 1500, mag: 8, reserve: 96, burn: 1 }, cost: 1600, sound: { crack: 0.03, body: 0.1, hi: 2400, lo: 200, thump: 392, vol: 0.5, string: true } };
WEAPONS.twins = { name: 'The Twins', up: 'The Quarrel', cls: 'PISTOL', auto: false, rpm: 760, dmg: 78, head: 2.6, mag: 20, reserve: 160, reload: 2.2, reloadEmpty: 2.5,
  spreadHip: 2.6, spreadAds: 0.9, recoil: { pitch: 1.3, yaw: 1.1, kick: 0.05, rot: 0.1 }, ads: 0.18, zoom: 1.12, move: 1.03, upg: { dmg: 190, mag: 32, reserve: 256, auto: true, rpm: 640 }, cost: 1200, sound: { crack: 0.1, body: 0.16, hi: 4200, lo: 520, thump: 180, vol: 0.5, mech: true }, hands: 'pistol' };
WEAPONS.bell = { name: 'School Bell', up: 'Last Bell', cls: 'BELL', auto: false, rpm: 70, dmg: 58, head: 1, pellets: 9, mag: 6, reserve: 48, reload: 2.4, range: 11, stagger: 1, pen: 6, push: 9,
  spreadHip: 13, spreadAds: 9, recoil: { pitch: 2.4, yaw: 1.2, kick: 0.07, rot: 0.2 }, ads: 0.24, zoom: 1.08, move: 0.96, upg: { dmg: 170, mag: 9, reserve: 81, range: 15, push: 13 }, cost: 1500, sound: { crack: 0.04, body: 0.2, hi: 3000, lo: 300, thump: 120, vol: 0.4, bell: true } };
WEAPONS.brolly = { name: 'Umbrella', up: 'Heavy Weather', cls: 'RIFLE', auto: false, rpm: 44, dmg: 760, head: 4, mag: 5, reserve: 50, reload: 2.7, reloadEmpty: 3.1, pen: 4,
  spreadHip: 6, spreadAds: 0.01, recoil: { pitch: 5.4, yaw: 0.8, kick: 0.12, rot: 0.24 }, ads: 0.32, zoom: 3.2, move: 0.94, upg: { dmg: 2200, mag: 8, reserve: 80, splash: { r: 2.6, dmg: 500 } }, cost: 2200, sound: { crack: 0.2, body: 0.5, hi: 2400, lo: 240, thump: 64, vol: 0.95, mech: true } };
// seven more that don't shoot bullets at all (toys.js knows what they do)
const TOY = { crack: 0.03, body: 0.09, hi: 1200, lo: 160, thump: 110, vol: 0.2 };
WEAPONS.sweeper = { name: 'Carpet Sweeper', up: 'Spring Cleaning', cls: 'TOY', auto: true, rpm: 600, dmg: 60, head: 1, mag: 90, reserve: 360, reload: 2.4, range: 11, suck: 8, full: 6,
  spreadHip: 3, spreadAds: 2, recoil: { pitch: 0.04, yaw: 0.16, kick: 0.004, rot: 0.004 }, ads: 0.26, zoom: 1.08, move: 0.95, upg: { dmg: 170, mag: 140, reserve: 560, range: 15, suck: 11 }, sound: { ...TOY, vol: 0.02, toy: 'none' } };
WEAPONS.jack = { name: 'Jack in the Box', up: 'Jack of All Trades', cls: 'TOY', auto: false, rpm: 60, dmg: 0, head: 1, mag: 2, reserve: 16, reload: 2.2, proj: { kind: 'jack', speed: 13, r: 5.2, dmg: 900, lure: 3.6 },
  spreadHip: 1, spreadAds: 0.2, recoil: { pitch: 2.4, yaw: 0.6, kick: 0.08, rot: 0.16 }, ads: 0.26, zoom: 1.1, move: 0.95, upg: { mag: 3, reserve: 24, proj: { kind: 'jack', speed: 14, r: 5.8, dmg: 2000, lure: 3.8 } }, sound: { ...TOY, toy: 'lob' } };
WEAPONS.gumball = { name: 'Gumball Machine', up: 'Jawbreaker', cls: 'TOY', auto: true, rpm: 290, dmg: 0, head: 2, mag: 24, reserve: 192, reload: 2.4, proj: { kind: 'gum', speed: 25, bounce: 4, dmg: 135 },
  spreadHip: 2.8, spreadAds: 0.7, recoil: { pitch: 0.7, yaw: 0.5, kick: 0.03, rot: 0.05 }, ads: 0.24, zoom: 1.15, move: 0.97, upg: { mag: 40, reserve: 320, proj: { kind: 'gum', speed: 29, bounce: 9, dmg: 340 } }, cost: 1500, sound: { ...TOY, toy: 'pop' } };
WEAPONS.record = { name: 'Long Player', up: 'Greatest Hits', cls: 'TOY', auto: false, rpm: 130, dmg: 0, head: 2.4, mag: 4, reserve: 32, reload: 2.1, proj: { kind: 'disc', speed: 20, dmg: 430 },
  spreadHip: 1.4, spreadAds: 0.1, recoil: { pitch: 0.8, yaw: 0.9, kick: 0.05, rot: 0.08 }, ads: 0.24, zoom: 1.15, move: 1.0, upg: { mag: 6, reserve: 48, proj: { kind: 'disc', n: 2, speed: 23, dmg: 1250 } }, sound: { ...TOY, toy: 'whirr' } };
WEAPONS.globe = { name: 'Snow Globe', up: 'Snowed In', cls: 'TOY', auto: false, rpm: 80, dmg: 0, head: 1, mag: 3, reserve: 21, reload: 2.3, proj: { kind: 'globe', speed: 17, r: 4.2, dmg: 70, cold: 5 },
  spreadHip: 1.2, spreadAds: 0.2, recoil: { pitch: 1.6, yaw: 0.4, kick: 0.05, rot: 0.12 }, ads: 0.24, zoom: 1.12, move: 0.98, upg: { mag: 5, reserve: 35, proj: { kind: 'globe', speed: 19, r: 6, dmg: 300, cold: 8 } }, sound: { ...TOY, toy: 'lob' } };
WEAPONS.typist = { name: 'Typewriter', up: 'Strong Letter', cls: 'TYPE', auto: true, rpm: 560, dmg: 64, head: 2.4, mag: 32, reserve: 256, reload: 2.2, reloadEmpty: 2.5, word: 320,
  spreadHip: 2.8, spreadAds: 0.6, recoil: { pitch: 0.7, yaw: 0.45, kick: 0.022, rot: 0.04 }, ads: 0.24, zoom: 1.25, move: 0.96, upg: { dmg: 155, mag: 52, reserve: 416, word: 1100 }, cost: 1700, sound: { crack: 0.03, body: 0.08, hi: 2400, lo: 260, thump: 150, vol: 0.4, toy: 'key' } };
WEAPONS.glove = { name: 'Boxing Day', up: 'Second Round', cls: 'TOY', auto: false, rpm: 78, dmg: 850, head: 1, mag: 8, reserve: 80, reload: 2.2, punch: 6.4,
  spreadHip: 1, spreadAds: 0.2, recoil: { pitch: 1.8, yaw: 0.5, kick: 0.07, rot: 0.08 }, ads: 0.22, zoom: 1.08, move: 1.0, upg: { dmg: 2300, mag: 12, reserve: 120, punch: 8.4 }, sound: { ...TOY, toy: 'none' } };
// and four from the bottom of the cupboard (toybox.js). the music box is never in the crate until somebody has found it
WEAPONS.pipe = { name: 'Bubble Pipe', up: 'Bath Night', cls: 'TOY', auto: true, rpm: 170, dmg: 0, head: 1, mag: 12, reserve: 108, reload: 2.2, proj: { kind: 'bubble', speed: 10, r: 0.42, dmg: 380, part: 0.7, secs: 2.1 },
  spreadHip: 4, spreadAds: 1.2, recoil: { pitch: 0.4, yaw: 0.5, kick: 0.02, rot: 0.04 }, ads: 0.24, zoom: 1.1, move: 1.0, upg: { mag: 20, reserve: 180, proj: { kind: 'bubble', speed: 13, r: 0.5, dmg: 1300, part: 1.2, secs: 1.8 } }, sound: { ...TOY, toy: 'blow' } };
WEAPONS.pegs = { name: 'Washing Line', up: 'Monday Morning', cls: 'TOY', auto: false, rpm: 230, dmg: 70, head: 2.2, mag: 12, reserve: 120, reload: 2.2, peg: 4, snap: 520,
  spreadHip: 1.8, spreadAds: 0.15, recoil: { pitch: 1.0, yaw: 0.5, kick: 0.04, rot: 0.06 }, ads: 0.22, zoom: 1.2, move: 1.0, upg: { dmg: 260, mag: 18, reserve: 180, peg: 7, snap: 1900 }, cost: 1500, sound: { ...TOY, toy: 'snap' } };
WEAPONS.rod = { name: 'Fishing Rod', up: 'The Big One', cls: 'TOY', auto: false, rpm: 90, dmg: 700, head: 1, mag: 6, reserve: 48, reload: 2.4, hook: 24, hold: 3.4,
  spreadHip: 0.8, spreadAds: 0.1, recoil: { pitch: 1.2, yaw: 0.6, kick: 0.05, rot: 0.1 }, ads: 0.24, zoom: 1.12, move: 1.0, upg: { dmg: 2200, mag: 9, reserve: 81, hook: 34, hold: 5 }, sound: { ...TOY, toy: 'none' } };
WEAPONS.musicbox = { name: 'Music Box', up: 'The Last Waltz', cls: 'TOY', auto: false, rpm: 34, dmg: 0, head: 1, mag: 3, reserve: 18, reload: 2.8, waltz: 12, secs: 3.6, last: 900,
  spreadHip: 1, spreadAds: 0.2, recoil: { pitch: 0.6, yaw: 0.4, kick: 0.02, rot: 0.05 }, ads: 0.26, zoom: 1.06, move: 0.98, upg: { mag: 5, reserve: 30, waltz: 16, secs: 3.2, last: 2600 }, sound: { ...TOY, toy: 'none' } };
for (const [id, w] of Object.entries(WEAPONS)) w.id = id;

/** The mangle's three pots of dye. Each one gives something and takes something. */
export const DIES = {
  heavy: { name: 'Iron dye', line: 'hits twice as hard, half the magazine', color: 0xff4a3a, css: '#ff6a4a', mod: (d) => ({ dmg: d.dmg * 1.9, mag: Math.max(1, Math.ceil(d.mag * 0.5)), reserve: Math.round(d.reserve * 0.7), stagger: 1, proj: d.proj && { ...d.proj, dmg: d.proj.dmg * 1.7 }, chain: d.chain, recoil: { ...d.recoil, pitch: d.recoil.pitch * 1.4, kick: d.recoil.kick * 1.3 } }) },
  ember: { name: 'Ember dye', line: 'sets them alight, softer hits', color: 0xffa020, css: '#ffb040', mod: (d) => ({ dmg: d.dmg * 0.75, burn: 1 }) },
  quick: { name: 'Feather dye', line: 'faster and deeper, shoots wide', color: 0x40e0c0, css: '#5ae8cc', mod: (d) => ({ dmg: d.dmg * 0.9, rpm: d.rpm * 1.35, mag: Math.ceil(d.mag * 1.5), reserve: Math.round(d.reserve * 1.3), spreadHip: d.spreadHip * 1.45, spreadAds: d.spreadAds * 1.6 + 0.2, recoil: { ...d.recoil, yaw: d.recoil.yaw * 1.4 } }) },
};
export const CRATE_POOL = [['stryzh', 9], ['falchion', 9], ['hound', 8], ['brakk', 8], ['kovac', 8], ['bastion', 7], ['elkhorn', 5], ['riveter', 6], ['lampiste', 7], ['fiddle', 7], ['twins', 7], ['bell', 7], ['brolly', 7], ['sweeper', 6], ['jack', 7], ['gumball', 7], ['record', 7], ['globe', 6], ['typist', 7], ['glove', 7], ['pipe', 7], ['pegs', 7], ['rod', 7], ['ondulator', 3], ['moth', 3]];

const _stats = {};
/** effective stats for a weapon instance. upgraded: false, or the die it was struck with */
export function stats(def, upgraded) {
  if (!upgraded) return def;
  const k = def.id + ':' + upgraded; if (_stats[k]) return _stats[k];
  const d = { ...def, ...def.upg, name: def.up, proj: def.upg.proj || def.proj, splash: def.upg.splash };
  return (_stats[k] = Object.assign(d, DIES[upgraded]?.mod(d)));
}

// ------------------------------------------------------------------ models
const M = {};
function mats() {
  if (M.metal) return M;
  // made on the bench: tin with chipped paint, whittled wood, black cloth tape, felt sleeves, clay hands
  const made = (kind, o, x = {}) => ps2(new THREE.MeshPhongMaterial({ shininess: 26, specular: 0x4a4a48, ...o }), true, { kind, ...x }), steel = (o) => made('tin', { shininess: 60, specular: 0xaeb4b8, ...o }), paint = (c) => made('tin', { color: c, shininess: 34, specular: 0x6a6a66 });
  M.metal = steel({ color: 0x50565c }); M.metal2 = steel({ color: 0xa8aca6, specular: 0xe0e4e0 });
  M.wood = made('wood', { color: 0xb06a30, shininess: 34, specular: 0x5a3a20 }); M.pale = made('wood', { color: 0xd8a45c, shininess: 30, specular: 0x5a4020 }); M.dark = made('wood', { color: 0x6a3a22, shininess: 40, specular: 0x5a3a28 });
  M.poly = made('felt', { color: 0x34302e, shininess: 8, specular: 0x222222 }); M.tape = made('felt', { color: 0x1e1f22, shininess: 30, specular: 0x55585c }); M.white = made('felt', { color: 0xe4dac0, shininess: 8 }); M.red = made('felt', { color: 0xc23a2c, shininess: 10 });
  M.brass = steel({ color: 0xe0b048, emissive: 0x1c1200, specular: 0xffe8b0, shininess: 70 }); M.copper = steel({ color: 0xd07a44, emissive: 0x1c0a00, specular: 0xffd0a8, shininess: 60 });
  M.paint = { kestrel: paint(0x3e5a66), kovac: paint(0x9a9e98), stryzh: paint(0xd89a2c), falchion: paint(0x54744a), elkhorn: paint(0x5a6068), hound: paint(0x9c2f28), brakk: paint(0x35597c), bastion: paint(0xd86a2a), riveter: paint(0x2f8a84), ondulator: paint(0xb8683a), lampiste: paint(0x3a5a4c), moth: paint(0x7a4460), fiddle: paint(0xa8542a), twins: paint(0xb89a5a), bell: paint(0xc89a40), brolly: paint(0x2a3448), sweeper: paint(0x5a7f7a), jack: paint(0x2f7a78), gumball: paint(0xb8322a), record: paint(0x7a4a2c), globe: paint(0x5a7f98), typist: paint(0x39484a), glove: paint(0xd0a048), pipe: paint(0x4a90a0), pegs: paint(0x5a7a94), rod: paint(0x3a6a52), musicbox: paint(0x7a2c44) };
  M.vinyl = made('clay', { color: 0x1a181c, shininess: 90, specular: 0xa0a0a8 }, { rough: '0.2' }); M.gum = [0xd8483a, 0xe8b03c, 0x4a9a8c, 0xe88aa0, 0xf0e4c4].map((c) => made('clay', { color: c, shininess: 80, specular: 0xaaaaaa })); M.pane = new THREE.MeshPhongMaterial({ color: 0xc8e8f0, transparent: true, opacity: 0.26, shininess: 120, specular: 0xffffff, depthWrite: false }); M.leather = made('clay', { color: 0xb42a24, shininess: 50, specular: 0x8a5a50 });
  M.shade = made('felt', { color: 0xf0c890, emissive: 0x5a3410, shininess: 6 }); M.lamp = new THREE.MeshBasicMaterial({ color: 0xffd878 }); M.jar = steel({ color: 0x9ac8b0, emissive: 0x1c3024, shininess: 90, specular: 0xffffff }); M.cloth2 = made('felt', { color: 0x46546c, shininess: 6 });
  M.glow = new THREE.MeshBasicMaterial({ color: 0x66ddff });
  M.glowRed = new THREE.MeshBasicMaterial({ color: 0xff5544 });
  M.sleeve = made('felt', { color: 0x9c2c34, shininess: 6, specular: 0x201010 }); // the usher's jacket you came in with
  M.cuff = made('felt', { color: 0xe8dec4, shininess: 6 });
  M.thread = made('felt', { color: 0xf2e6c8, shininess: 6 });
  M.glove = made('felt', { color: 0x5a4430, shininess: 6 });
  M.skin = made('clay', { color: 0xe0aa84, shininess: 24, specular: 0x4a3a30 }, { rim: true });
  M.knife = steel({ color: 0xa4aaae, emissive: 0x0c0c0c, specular: 0xffffff, shininess: 80 });
  // reforged finish: veins that crawl, one colour per die
  M.camoTex = [];
  M.camos = {};
  for (const [id, hot, mid] of [['heavy', '#ff4a30', '#5a120a'], ['ember', '#ffb030', '#6a2c06'], ['quick', '#4af0d0', '#0c4a4a'], ['true', '#ff2266', '#4a0a3a']]) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = pen(c);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const v = Math.sin(i * 0.589 + Math.sin(j * 0.393) * 2) + Math.cos(j * 0.589 + i * 0.196); x.fillStyle = v > 1.05 ? hot : v > 0.35 ? mid : '#16141a'; x.fillRect(i, j, 1, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; M.camoTex.push(t);
    M.camos[id] = steel({ map: t, emissive: 0x777777, emissiveMap: t });
  }
  return M;
}

/** a box with its edges knocked off, so every part catches a line of light */
const chamfered = {};
export function chamfer(sx, sy, sz) {
  const key = [sx, sy, sz].map((v) => v.toFixed(4)).join(); if (chamfered[key]) return chamfered[key];
  const c = Math.min(0.006, Math.min(sx, sy, sz) * 0.24), h = [sx / 2, sy / 2, sz / 2], P = [], N = [], U = [];
  const v = (s, ax) => s.map((k, i) => k * (i === ax ? h[i] : h[i] - c));
  const tri = (a, b, d) => { const e = new THREE.Vector3().fromArray(b).sub(_a.fromArray(a)), f = new THREE.Vector3().fromArray(d).sub(_a), n = e.cross(f).normalize(); if (n.x * a[0] + n.y * a[1] + n.z * a[2] < 0) { [b, d] = [d, b]; n.negate(); } const ax = Math.abs(n.x) > 0.8 ? [2, 1] : Math.abs(n.y) > 0.8 ? [0, 2] : [0, 1]; for (const p of [a, b, d]) { P.push(...p); N.push(n.x, n.y, n.z); U.push(p[ax[0]] * 14 + 0.5, p[ax[1]] * 14 + 0.5); } };
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, w = (ax + 2) % 3, at = (sa, su, sw) => { const s = [0, 0, 0]; s[ax] = sa; s[u] = su; s[w] = sw; return s; };
    for (const sa of [-1, 1]) { quad(v(at(sa, -1, -1), ax), v(at(sa, 1, -1), ax), v(at(sa, 1, 1), ax), v(at(sa, -1, 1), ax));
      for (const su of [-1, 1]) quad(v(at(sa, su, -1), ax), v(at(sa, su, 1), ax), v(at(sa, su, 1), u), v(at(sa, su, -1), u)); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) tri(v([a, b, d], 0), v([a, b, d], 1), v([a, b, d], 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return (chamfered[key] = edges(g, 'box'));
}
const _a = new THREE.Vector3(), _home = new THREE.Vector3(0, 0.03, 0.02);
function box(g, mat, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(chamfer(sx, sy, sz), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
}
function rear(g, sy, z) { // rear notch sight: two posts with a gap
  for (const sx of [-0.013, 0.013]) box(g, M.metal2, 0.008, 0.022, 0.008, sx, sy - 0.007, z);
  box(g, M.metal2, 0.034, 0.006, 0.008, 0, sy - 0.016, z);
}
function cyl(g, mat, r, len, x, y, z, seg = 10, rx = Math.PI / 2) {
  const m = new THREE.Mesh(edges(new THREE.CylinderGeometry(r, r, len, Math.max(12, seg)), 'cyl'), mat);
  m.position.set(x, y, z); m.rotation.x = rx; g.add(m); return m;
}

/** press every piece of one stuff together, so a gun costs a handful of draws. keep: parts that move on their own */
export function bake(g, keep = []) {
  const by = new Map(), gone = []; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), mx = new THREE.Matrix4();
  const walk = (o) => { if (keep.includes(o)) return; if (o.isMesh) { const L = by.get(o.material) || by.set(o.material, []).get(o.material); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(mx.multiplyMatrices(inv, o.matrixWorld)); if (!q.attributes.aBox) edges(q, 'box', undefined, false); L.push(q); gone.push(o); } for (const c of [...o.children]) walk(c); };
  for (const c of [...g.children]) walk(c); for (const o of gone) o.removeFromParent();
  for (const [mat, L] of by) { const names = ['position', 'normal', 'uv', 'aBox', 'aHalf']; for (const q of L) for (const k of Object.keys(q.attributes)) if (!names.includes(k)) q.deleteAttribute(k); g.add(new THREE.Mesh(L.length > 1 ? mergeGeometries(L, false) : L[0], mat)); }
}

const cone = (g, mat, r0, r1, len, x, y, z, tilt = 0) => { const m = new THREE.Mesh(edges(new THREE.CylinderGeometry(r0, r1, len, 18), 'ball'), mat); m.position.set(x, y, z); m.rotation.x = Math.PI / 2 + tilt; g.add(m); return m; };
const ring = (g, mat, R, r, x, y, z) => { const m = new THREE.Mesh(edges(new THREE.TorusGeometry(R, r, 8, 22), 'ball'), mat); m.position.set(x, y, z); g.add(m); return m; };
/** a bent rod through the points. r: one thickness, or one for each point. flat: squeezes it sideways */
function pipe(g, mat, pts, r, flat = [1, 1, 1]) {
  const C = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = (pts.length - 1) * 7, S = 12, P = [], N = [], I = [], U = [], fr = C.computeFrenetFrames(n, false), R = (t) => { if (!Array.isArray(r)) return r; const q = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(q)); return r[i] + (r[i + 1] - r[i]) * (q - i); }, v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, p = C.getPoint(t), q = R(t); for (let k = 0; k <= S; k++) { const a = k / S * 6.2832; v.set(0, 0, 0).addScaledVector(fr.normals[i], Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); P.push(p.x + v.x * q * flat[0], p.y + v.y * q * flat[1], p.z + v.z * q * flat[2]); N.push(v.x, v.y, v.z); U.push(t * 3, k / S); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [i, s] of [[0, -1], [n, 1]]) { const p = C.getPoint(i / n), t = C.getTangent(i / n), c = P.length / 3; P.push(p.x, p.y, p.z); N.push(t.x * s, t.y * s, t.z * s); U.push(0.5, 0.5); for (let k = 0; k <= S; k++) { const o = (i * (S + 1) + k) * 3; P.push(P[o], P[o + 1], P[o + 2]); N.push(t.x * s, t.y * s, t.z * s); U.push(0, 0); } for (let k = 0; k < S; k++) s < 0 ? I.push(c, c + 1 + k, c + 2 + k) : I.push(c, c + 2 + k, c + 1 + k); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); const m = new THREE.Mesh(edges(q, 'ball'), mat); g.add(m); return m;
}
const wrapAt = (g, mat, x, y, z, sx, sy, n, dz) => { for (let i = 0; i < n; i++) box(g, mat, sx, sy, dz * 0.86, x, y, z + i * dz, 0, 0, i % 2 ? 0.03 : -0.02); };
const group = (g, x = 0, y = 0, z = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); g.add(q); return q; };

/** Build a gun model (guns.js knows the shapes). Returns { group, mag, slide, muzzle, eject, sightY, hands:{r,l}, spin, twin, scope } */
export function buildGun(id, upgraded) {
  const m = mats(), g = new THREE.Group(), camo = upgraded ? m.camos[upgraded] || m.camos.true : null, P = camo || m.paint[id] || m.metal, muzzle = new THREE.Object3D(), eject = new THREE.Object3D();
  const d = MODELS[id](g, { m, P, up: upgraded, box, cyl, cone, ring, pipe, rear, wrapAt, group, edges }), { mag, slide, hands } = d; muzzle.position.set(...d.muzzle); eject.position.set(...d.eject);
  if (d.trig !== null) { const h = hands.r, ty = d.trig ?? -0.036, tz = h[2] - (d.trig ? 0.055 : 0.065); box(g, m.metal2, 0.006, 0.022, 0.006, 0, ty, tz, 0.25); box(g, m.metal, 0.01, 0.005, 0.055, 0, ty - 0.019, tz); box(g, m.metal, 0.01, 0.024, 0.005, 0, ty - 0.008, tz - 0.026); }
  if (d.tag !== false) { const z = d.tagZ ?? hands.r[2] - 0.03; box(g, m.white, 0.002, 0.034, 0.05, 0.036, -0.03, z, 0.15, 0.1, 0.08); box(g, m.tape, 0.003, 0.004, 0.03, 0.0375, -0.026, z, 0.15, 0.1); } // a paper tag tied on
  g.add(muzzle); g.add(eject);
  if (mag) mag.userData.home = { p: mag.position.clone(), r: mag.rotation.clone(), vis: mag.visible };
  if (slide) slide.userData.home = slide.position.clone();
  bake(g, [mag, slide, muzzle, eject, d.arm].filter(Boolean)); for (const q of [mag, slide, d.arm]) if (q?.isGroup) bake(q);
  return { ...d, group: g, mag, slide, muzzle, eject, sightY: d.sightY, hands, spin: d.spin, twin: d.twin, scope: d.scope };
}

/** a forearm and a gloveless hand wrapped round whatever is at `hand` */
function limb(parent, hand, elbow, side = 1) {
  const g = new THREE.Group(), h = new THREE.Vector3(...hand), e = new THREE.Vector3(...elbow), d = e.clone().sub(h), len = d.length(); d.normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
  const tube = (m, r0, r1, a, b) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, (b - a) * len, 9), m); c.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(c); o.quaternion.copy(q); o.position.copy(h).addScaledVector(d, (a + b) / 2 * len); g.add(o); };
  tube(M.skin, 0.024, 0.03, 0.06, 0.34); tube(M.cuff, 0.037, 0.038, 0.26, 0.34); tube(M.sleeve, 0.042, 0.062, 0.32, 1.05); tube(M.brass, 0.0445, 0.0445, 0.345, 0.36); tube(M.brass, 0.0455, 0.0455, 0.38, 0.395);
  const btn = new THREE.Mesh(chamfer(0.012, 0.012, 0.012), M.brass); btn.position.copy(h).addScaledVector(d, len * 0.4).add(new THREE.Vector3(side * 0.035, 0.028, 0)); g.add(btn);
  const roll = (r, len, x, y, z, rx, ry, rz) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 9), M.skin); c.position.set(x, y, z); c.rotation.set(rx, ry, rz); g.add(c); };
  { const p = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 9), M.skin); p.scale.set(0.95, 1.08, 1.0); p.position.set(h.x + side * 0.014, h.y - 0.002, h.z + 0.014); g.add(p); }          // a lump for the palm
  for (let i = 0; i < 3; i++) { const y = h.y + 0.021 - i * 0.0225; roll(0.0118, 0.034, h.x, y, h.z - 0.024, 0, 0, Math.PI / 2 + 0.06 * (i - 1)); roll(0.0112, 0.018, h.x - side * 0.026, y - 0.001, h.z - 0.008, Math.PI / 2, 0, 0); }   // three fingers round the front, like every puppet
  roll(0.0122, 0.034, h.x - side * 0.02, h.y + 0.037, h.z - 0.004, Math.PI / 2 - 0.25, 0, side * -0.3);                                                                  // thumb
  for (let i = 0; i < 4; i++) { const f = 0.44 + i * 0.1, st = new THREE.Mesh(chamfer(0.004, 0.018, 0.004), M.thread); st.position.copy(h).addScaledVector(d, len * f); const r = 0.045 + (f - 0.32) * 0.026; st.position.x += -side * r * 0.45; st.position.y += r * 0.88; st.rotation.set(0.9, 0, i % 2 ? 0.5 : -0.5); g.add(st); } // a seam sewn by hand
  bake(g);
  parent.add(g); return g;
}

function buildKnife() {
  const m = mats();
  const g = new THREE.Group();
  box(g, m.knife, 0.012, 0.03, 0.2, 0, 0, -0.12);
  box(g, m.poly, 0.022, 0.035, 0.1, 0, 0, 0.03);
  box(g, m.metal2, 0.05, 0.012, 0.012, 0, 0, -0.02);
  limb(g, [0, -0.01, 0.04], [0.1, -0.15, 0.34]);
  return g;
}
function buildGrenade() {
  const m = mats();
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 6), ps2(new THREE.MeshLambertMaterial({ color: 0x3a4a2a }), true)); g.add(b);
  box(g, m.metal2, 0.02, 0.03, 0.02, 0, 0.05, 0);
  limb(g, [0, -0.02, 0.03], [-0.1, -0.18, 0.32], -1);
  return g;
}
function buildBottle(color) {
  const m = mats();
  const g = new THREE.Group();
  const glass = new THREE.MeshBasicMaterial({ color });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 10), glass); g.add(b);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.07, 6), glass); n.position.y = 0.1; g.add(n);
  box(g, m.paper || m.metal2, 0.072, 0.06, 0.02, 0, 0, 0.03);
  limb(g, [0, -0.02, 0.04], [0.12, -0.2, 0.3]);
  return g;
}

// ------------------------------------------------------------------ weapon system
export class WeaponSystem {
  constructor(game) {
    this.game = game;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
    this.root = new THREE.Group(); // follows camera space directly
    this.scene.add(this.root);
    this.amb = new THREE.HemisphereLight(0xb0c0d8, 0x403020, 1.1); this.scene.add(this.amb);
    this.key = new THREE.DirectionalLight(0xffe0c0, 2.2); this.key.position.set(-0.4, 1, 0.6);
    this.rim = new THREE.DirectionalLight(0x90b0e0, 1.3); this.rim.position.set(0.7, 0.5, -0.8); this.scene.add(this.rim); this.scene.add(this.key);
    this.flashLight = new THREE.PointLight(0xffc070, 0, 3, 1); this.flashLight.position.set(0.1, 0, -0.6); this.scene.add(this.flashLight);
    mats();
    // muzzle flash
    // every shot is a drawing, held up in front of the barrel and changed for the next one
    this.pics = shots(); this.flashMat = new THREE.MeshBasicMaterial({ map: this.pics.bang[0], transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.flash = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), this.flashMat); this.flash.add(f1); this.flash.renderOrder = 6;
    this.smokeMat = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ map: this.pics.smoke[0], transparent: true, depthWrite: false, opacity: 0 })); this.smokes = this.smokeMat.map((q) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), q); s.visible = false; s.renderOrder = 5; this.scene.add(s); return { m: s, t: 9, vx: 0 }; }); this.smokeI = 0;
    // brass shells (viewmodel space)
    this.shells = [];
    const sg = new THREE.BoxGeometry(0.008, 0.008, 0.022);
    for (let i = 0; i < 12; i++) { const s = new THREE.Mesh(sg, M.brass); s.visible = false; this.scene.add(s); this.shells.push({ m: s, v: new THREE.Vector3(), t: 0 }); }
    this.dropMags = [];
    this.knife = buildKnife(); this.knife.visible = false; this.root.add(this.knife);
    this.grenadeVM = buildGrenade(); this.grenadeVM.visible = false; this.root.add(this.grenadeVM);
    this.bottle = null;
    this.models = {};
    this.slots = [];
    this.cur = 0;
    this.state = 'idle'; this.st = 0; this.stDur = 0;
    this.cool = 0; this.adsT = 0; this.sprintT = 0; this.bloom = 0;
    this.kick = 0; this.kickRot = 0; this.recoilP = 0; this.recoilY = 0;
    this.sway = new THREE.Vector2(); this.swayV = new THREE.Vector2();
    this.bobPhase = 0; this.bobAmt = 0;
    this.swapT = 1; // 0 lowered → 1 raised
    this.flashT = 0;
    this.burst = 0;
    this.lastSlot = -1;
  }

  get w() { return this.slots[this.cur]; }
  get def() { const w = this.w; return w ? stats(WEAPONS[w.id], w.upgraded) : null; }

  give(id, upgraded = false, { replace = true } = {}) {
    const d = stats(WEAPONS[id], upgraded);
    const inst = { id, upgraded, mag: d.mag, reserve: d.reserve };
    const has = this.slots.findIndex((s) => s.id === id);
    if (has >= 0) { this.slots[has] = inst; this.switchTo(has, true); return; }
    if (this.slots.length < 2) { this.slots.push(inst); this.switchTo(this.slots.length - 1, true); return; }
    if (replace) { this.slots[this.cur] = inst; this.switchTo(this.cur, true); }
  }
  has(id) { return this.slots.find((s) => s.id === id); }
  takeCurrent() { // hand weapon to the upgrade machine
    const w = this.slots.splice(this.cur, 1)[0];
    this.cur = 0; this.switchTo(0, true);
    return w;
  }
  refill() { for (const s of this.slots) { const d = stats(WEAPONS[s.id], s.upgraded); s.reserve = d.reserve; s.mag = d.mag; } }

  model(w) {
    const key = w.id + (w.upgraded ? '+' + w.upgraded : '');
    if (!this.models[key]) {
      const mdl = buildGun(w.id, w.upgraded);
      const holder = new THREE.Group(); holder.add(mdl.group);
      const h = mdl.hands;
      limb(mdl.group, h.r, [h.r[0] + 0.1, h.r[1] - 0.16, h.r[2] + 0.28], 1);
      mdl.left = limb(mdl.group, h.l, [h.l[0] - 0.16, h.l[1] - 0.2, h.l[2] + 0.22], -1);
      bake(mdl.group, [mdl.mag, mdl.slide, mdl.muzzle, mdl.eject, mdl.left, mdl.arm].filter(Boolean)); mdl.holder = holder;
      this.models[key] = mdl;
    }
    return this.models[key];
  }

  switchTo(i, instant = false) {
    if (!this.slots.length) { this.showModel(null); return; }
    i = ((i % this.slots.length) + this.slots.length) % this.slots.length;
    if (!instant && (i === this.cur || this.state !== 'idle')) return;
    if (instant) {
      if (this.bottle) { this.root.remove(this.bottle); this.bottle = null; }
      this.knife.visible = false; this.grenadeVM.visible = false; this.adsT = 0;
      this.cur = i; this.showModel(this.model(this.slots[i])); this.setState('raise', 0.45); this.swapT = 0; this.game.audio.swap(); return; }
    this.pendingSlot = i;
    this.setState('lower', 0.25);
    this.game.audio.swap();
  }
  showModel(mdl) {
    if (this.scoped) { this.scoped = false; this.game.hud.scope?.(false); }
    if (this.shown) this.root.remove(this.shown.holder);
    this.shown = mdl;
    if (mdl) this.root.add(mdl.holder);
  }
  setState(s, dur) { this.state = s; this.st = 0; this.stDur = dur; }

  canAct() { return this.state === 'idle' || this.state === 'reload' || (this.state === 'raise' && this.st > 0.2); }

  // ------------------------------------------------------------ update
  update(dt, inp, p) {
    const g = this.game, def = this.def, w = this.w;
    const perks = g.player.perks;
    this.st += dt;
    this.cool -= dt;
    this.flashT -= dt;
    this.bloom = Math.max(0, this.bloom - dt * 6);
    const downed = p.downed; if (downed || p.sprinting || this.state === 'lower' || this.state === 'drink' || this.state === 'knife') inp.aim = false; // running, changing hands or falling puts the gun down

    // swap / knife / grenade requests
    if (!downed && g.inputEnabled) {
      if ((inp.pressed('swap') || inp.wheel !== 0) && this.slots.length > 1 && this.canAct()) this.switchTo(this.cur + 1);
      if (inp.pressed('slot1') && this.canAct()) this.switchTo(0);
      if (inp.pressed('slot2') && this.canAct()) this.switchTo(1);
      if (inp.pressed('knife') && this.state !== 'knife' && this.state !== 'drink' && this.state !== 'grenade') this.startKnife();
      if (inp.pressed('grenade') && p.grenades > 0 && this.canAct()) this.startGrenade();
    }

    // state machine
    switch (this.state) {
      case 'lower':
        this.swapT = 1 - this.st / this.stDur;
        if (this.st >= this.stDur) { this.cur = this.pendingSlot; this.showModel(this.model(this.slots[this.cur])); this.setState('raise', 0.4); }
        break;
      case 'raise':
        this.swapT = Math.min(1, this.st / this.stDur);
        if (this.st >= this.stDur) { this.swapT = 1; this.setState('idle', 0); }
        break;
      case 'reload': this.updateReload(dt); break;
      case 'knife': this.updateKnife(dt); break;
      case 'grenade': this.updateGrenade(dt); break;
      case 'drink': this.updateDrink(dt); break;
      case 'away': this.swapT = Math.max(0, this.swapT - dt * 4); break;
    }

    // ADS + sprint pose
    const wantAds = !!def && inp.held('ads') && (this.state === 'idle' || this.state === 'raise') && !p.sprinting && g.inputEnabled;
    const adsSpeed = def ? 1 / def.ads : 5;
    this.adsT = THREE.MathUtils.clamp(this.adsT + (wantAds ? dt : -dt) * adsSpeed, 0, 1);
    this.sprintT = THREE.MathUtils.clamp(this.sprintT + (p.sprinting && this.state !== 'knife' ? dt : -dt) * 6, 0, 1);

    // fire
    if (def && w && g.inputEnabled) {
      const wantFire = def.auto ? inp.held('fire') : inp.pressed('fire');
      if (wantFire) {
        if (p.sprinting) p.stopSprint();
        if (this.state === 'reload' && def.shells && w.mag > 0) { this.setState('idle', 0); }
        if ((this.state === 'idle' || (this.state === 'raise' && this.st > 0.25)) && this.cool <= 0 && this.sprintT < 0.35) {
          if (w.mag > 0) this.fire(def, w, p);
          else if (inp.pressed('fire')) { g.audio.dryFire(); this.cool = 0.25; if (w.reserve > 0) this.startReload(); }
        }
      }
      if (inp.pressed('reload') && !g.promptActive && w.mag < def.mag && w.reserve > 0 && (this.state === 'idle' || this.state === 'raise')) this.startReload();
      if (this.state === 'idle' && w.mag === 0 && w.reserve > 0 && this.cool <= -0.15) this.startReload();
    }

    this.updateShells(dt);
    this.pose(dt, inp, p);
  }

  fire(def, w, p) {
    const g = this.game;
    const rate = def.rpm * (g.player.perks.has('twinfire') ? 1.33 : 1);
    this.cool = 60 / rate;
    w.mag--;
    const ads = this.adsT;
    const moving = Math.min(1, p.speed2d / 4);
    let spread = THREE.MathUtils.lerp(def.spreadHip * (1 + moving * 0.6 + (p.onGround ? 0 : 1.5)), def.spreadAds * (1 + moving * 0.3), ads) + this.bloom * (1 - ads * 0.7);
    if (p.crouching) spread *= 0.8;
    if (g.blackout > 0.5) spread *= 1.1;
    const shotId = g.newShot(); g.level.beast?.hear(g.player.pos, 1);
    const origin = g.camera.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(); g.camera.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, g.camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const pellets = def.pellets || 1;
    const muzzleW = this.muzzleWorld();
    for (let i = 0; i < pellets; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.tan(spread * D2R);
      const dir = fwd.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
      if (def.suck) g.toys.suck(origin, fwd, def, muzzleW, shotId);
      else if (def.punch) { g.toys.punch(origin, fwd, def, shotId); this.punchT = 0.001; this.punchFar = 1; }
      else if (def.waltz) g.toys.waltz(origin, fwd, def, shotId);
      else if (def.hook) g.toys.cast(origin, dir, def, shotId);
      else if (def.proj) for (let k = 0; k < (def.proj.n || 1); k++) g.launchProjectile(muzzleW, k ? dir.clone().addScaledVector(right, (k % 2 ? 1 : -1) * 0.16 * Math.ceil(k / 2)).addScaledVector(up, 0.05 * k).normalize() : dir, def, w.upgraded);
      else if (def.chain) g.fireChain(origin, dir, def, w.upgraded, muzzleW, shotId);
      else g.hitscan(origin, dir, def, w.upgraded, shotId, muzzleW, pellets > 1 ? 1 : (def.auto ? (w.mag % 2 === 0) : true));
    }
    g.endShot(shotId);
    // feel
    const adsMul = 1 - ads * 0.45;
    const rc = def.recoil;
    this.recoilP += rc.pitch * adsMul * (0.85 + Math.random() * 0.3);
    this.recoilY += rc.yaw * adsMul * (Math.random() * 2 - 1);
    this.kick += rc.kick * (1 - ads * 0.4);
    this.kickRot += rc.rot * (1 - ads * 0.5);
    this.bloom = Math.min(def.spreadHip * 1.2, this.bloom + def.spreadHip * 0.18);
    this.flashT = 0.075; this.flashI = (this.flashI || 0) + 1; { const k = def.cls === 'TOY' ? 'pow' : def.cls === 'BELL' ? 'ring' : def.cls === 'FLAME' ? 'flame' : def.proj?.kind === 'moth' ? 'pow' : def.cls === 'WONDER' ? 'zap' : 'bang'; this.flashMat.map = this.pics[k][this.flashI % 3]; }
    if (this.shown?.twin) this.shown.muzzle.position.x *= -1; if (this.shown?.spin) this.spinV = 16; if (def.id === 'kovac' && this.shown?.mag) this.shown.mag.rotation.z += 1.047;
    if (!['WONDER', 'FLAME', 'TOY'].includes(def.cls) && this.shown) { const q = this.smokes[this.smokeI = (this.smokeI + 1) % 3]; this.shown.muzzle.getWorldPosition(q.m.position); q.t = 0; q.vx = (Math.random() - 0.5) * 0.12; q.m.visible = true; q.m.rotation.z = Math.random() * 6; }
    if (def.suck || def.punch || def.waltz || def.hook || ['jack', 'bubble'].includes(def.proj?.kind)) this.flashT = 0; if (def.sound.toy === 'key') this.typed = (this.typed || 0) + 1;
    g.audio.gun(def, w.upgraded);
    if (def.cls !== 'TOY') g.muzzleLight(muzzleW, def.cls === 'WONDER' ? 0x66ddff : w.upgraded ? DIES[w.upgraded]?.color ?? 0xff4488 : 0xffb050);
    if (def.cls !== 'WONDER' && def.cls !== 'TOY') g.fx.puff(muzzleW, fwd, def.cls === 'SHOTGUN' || def.cls === 'LAUNCHER' ? 4 : 1);
    g.player.shake(rc.pitch * 0.02);
    g.input.rumble(Math.min(1, rc.pitch * 0.12), 0.4, 70);
    g.stats.shots += 1;
    if (this.shown?.slide && !this.shown.spin && !this.shown.twin && def.cls !== 'SHOTGUN' && def.cls !== 'WONDER' && !this.shown.reach && !this.shown.carriage && !this.shown.still) { this.shown.slide.position.z = this.shown.slide.userData.home.z + 0.03; }
    if (!['WONDER', 'LAUNCHER', 'BOW', 'BELL', 'FLAME', 'TOY', 'TYPE'].includes(def.cls) && def.id !== 'kovac') this.ejectShell(def.cls === 'SHOTGUN' ? 0.6 : 0);
    if (def.cls === 'SHOTGUN') { this.pumpT = 0.001; }
    if (def.cls === 'LAUNCHER' && w.mag === 0) this.cool = 0.35;
  }

  muzzleWorld() {
    const v = new THREE.Vector3();
    if (!this.shown) return this.game.camera.getWorldPosition(v);
    this.shown.muzzle.getWorldPosition(v); // in viewmodel camera space (camera at origin)
    // convert viewmodel-space point to world: vm camera == player camera orientation
    v.applyMatrix4(this.camera.matrixWorldInverse);
    v.z *= 0.9;
    v.applyMatrix4(this.game.camera.matrixWorld);
    return v;
  }

  ejectShell(delay) {
    if (!this.shown) return;
    const s = this.shells.find((x) => !x.m.visible) || this.shells[0];
    const p = new THREE.Vector3(); this.shown.eject.getWorldPosition(p);
    s.m.position.copy(p); s.m.visible = true; s.t = 0; s.delay = delay;
    s.v.set(1.2 + Math.random() * 0.6, 1.0 + Math.random() * 0.6, 0.3 + Math.random() * 0.3);
    s.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    if (delay) s.m.visible = false, s.pending = true;
    this.game.audio.shell(!!this.def?.pellets);
  }
  updateShells(dt) {
    for (const s of this.shells) {
      if (s.pending) { s.delay -= dt; if (s.delay <= 0) { s.pending = false; s.m.visible = true; if (this.shown) this.shown.eject.getWorldPosition(s.m.position); } continue; }
      if (!s.m.visible) continue;
      s.t += dt; s.v.y -= 6 * dt;
      s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += dt * 20; s.m.rotation.y += dt * 13;
      if (s.t > 0.6) s.m.visible = false;
    }
    for (let i = this.dropMags.length - 1; i >= 0; i--) {
      const d = this.dropMags[i]; d.t += dt; d.v.y -= 5 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += dt * 3;
      if (d.t > 0.8) { this.scene.remove(d.m); this.dropMags.splice(i, 1); }
    }
  }

  // ------------------------------------------------------------ reload
  startReload() {
    const def = this.def, w = this.w;
    if (!def || w.reserve <= 0 || w.mag >= def.mag) return;
    const q = this.game.player.perks.has('quickdraw') ? 0.5 : 1;
    this.reloadEmpty = w.mag === 0;
    if (def.shells) { this.setState('reload', 0.35 * q); this.shellPhase = 'open'; }
    else this.setState('reload', (this.reloadEmpty && def.reloadEmpty ? def.reloadEmpty : def.reload) * q);
    this.relEvents = { out: false, in: false, bolt: false };
    this.adsT = Math.min(this.adsT, 0.3);
  }
  updateReload() {
    const def = this.def, w = this.w, mdl = this.shown, a = this.game.audio;
    if (!def) return;
    const q = this.game.player.perks.has('quickdraw') ? 0.5 : 1;
    if (def.shells) {
      if (this.shellPhase === 'open') { if (this.st >= this.stDur) { this.shellPhase = 'load'; this.st = 0; this.stDur = def.reload * q; } return; }
      if (this.shellPhase === 'load') {
        if (mdl.mag) { mdl.mag.visible = this.st < this.stDur * 0.6; mdl.mag.position.y = mdl.mag.userData.home.p.y - 0.08 + Math.min(1, this.st / (this.stDur * 0.6)) * 0.05; }
        if (this.st >= this.stDur) {
          w.mag++; w.reserve--; a.magIn();
          if (w.mag >= def.mag || w.reserve <= 0) { this.shellPhase = 'close'; this.st = 0; this.stDur = 0.35 * q; if (mdl.mag) mdl.mag.visible = false; }
          else this.st = 0;
        }
        return;
      }
      if (this.shellPhase === 'close') { if (this.st > this.stDur * 0.5 && !this.relEvents.bolt) { this.relEvents.bolt = true; a.bolt(); this.pumpT = 0.001; } if (this.st >= this.stDur) this.setState('idle', 0); }
      return;
    }
    const f = this.st / this.stDur;
    if (mdl.mag && !def.proj && def.cls !== 'WONDER') {
      const h = mdl.mag.userData.home;
      if (f > 0.22 && !this.relEvents.out) {
        this.relEvents.out = true; a.magOut();
        // drop a copy of the mag
        const drop = mdl.mag.clone(); mdl.mag.getWorldPosition(drop.position); mdl.mag.getWorldQuaternion(drop.quaternion);
        drop.scale.setScalar(1); this.scene.add(drop);
        this.dropMags.push({ m: drop, v: new THREE.Vector3(0.1, -0.6, 0.2), t: 0 });
        mdl.mag.visible = false;
      }
      if (f > 0.45 && f < 0.75) { mdl.mag.visible = true; const k = (f - 0.45) / 0.3; mdl.mag.position.set(h.p.x - (1 - k) * 0.05, h.p.y - (1 - k) * 0.22, h.p.z + (1 - k) * 0.05); }
      if (f >= 0.75) { mdl.mag.position.copy(h.p); mdl.mag.visible = h.vis; }
    } else if (mdl.mag && def.proj) {
      if (f > 0.3 && f < 0.7) { mdl.mag.visible = true; const k = (f - 0.3) / 0.4; const h = def.proj.kind ? mdl.mag.userData.home.p : _home; mdl.mag.position.set(h.x, h.y - (1 - k) * 0.15, h.z + (1 - k) * 0.1); } else mdl.mag.visible = false;
      if (f > 0.15 && !this.relEvents.out) { this.relEvents.out = true; a.magOut(); }
    } else if (f > 0.2 && !this.relEvents.out) { this.relEvents.out = true; a.magOut(); }
    if (f > 0.72 && !this.relEvents.in) { this.relEvents.in = true; a.magIn(); }
    if (this.reloadEmpty && f > 0.86 && !this.relEvents.bolt) { this.relEvents.bolt = true; a.bolt(); if (mdl.slide) mdl.slide.position.z = mdl.slide.userData.home.z + 0.05; }
    if (f >= 1) {
      const need = def.mag - w.mag, take = Math.min(need, w.reserve);
      w.mag += take; w.reserve -= take;
      if (mdl.mag) { mdl.mag.position.copy(mdl.mag.userData.home.p); mdl.mag.visible = mdl.mag.userData.home.vis; }
      this.setState('idle', 0);
    }
  }

  // ------------------------------------------------------------ knife / grenade / drink
  startKnife() {
    this.prevState = this.state === 'reload' ? 'idle' : this.state;
    if (this.shown?.mag) { this.shown.mag.position.copy(this.shown.mag.userData.home.p); this.shown.mag.visible = this.shown.mag.userData.home.vis; }
    this.setState('knife', 0.55); this.knifeHit = false;
    this.game.audio.knife(false);
    this.game.player.lunge();
  }
  updateKnife() {
    const f = this.st / this.stDur;
    this.knife.visible = f < 0.75;
    const a = Math.min(1, f / 0.35);
    this.knife.position.set(0.25 - a * 0.42, -0.12 + Math.sin(a * Math.PI) * 0.05, -0.35);
    this.knife.rotation.set(-0.2, 0.9 - a * 1.6, -0.4 + a * 0.3);
    if (f > 0.18 && !this.knifeHit) { this.knifeHit = true; this.game.knifeHit(); }
    if (f >= 1) { this.knife.visible = false; this.setState('raise', 0.2); this.swapT = 0.4; }
  }
  startGrenade() { this.setState('grenade', 0.7); this.thrown = false; this.game.audio.pin(); }
  updateGrenade() {
    const f = this.st / this.stDur;
    this.grenadeVM.visible = f < 0.45;
    this.grenadeVM.position.set(-0.15, -0.1 + Math.sin(Math.min(1, f / 0.45) * Math.PI) * 0.15, -0.3 - f * 0.2);
    this.grenadeVM.rotation.set(-f * 3, 0, 0);
    if (f > 0.4 && !this.thrown) { this.thrown = true; this.game.throwGrenade(); }
    if (f >= 1) { this.setState('raise', 0.25); this.swapT = 0.3; }
  }
  startDrink(color) {
    if (this.bottle) this.root.remove(this.bottle);
    this.bottle = buildBottle(color); this.root.add(this.bottle);
    this.setState('drink', 2.1);
    this.adsT = 0;
  }
  updateDrink() {
    const f = this.st / this.stDur;
    const up = Math.min(1, f / 0.25), down = Math.max(0, (f - 0.8) / 0.2);
    this.bottle.position.set(0.05, -0.35 + up * 0.25 - down * 0.4, -0.3);
    this.bottle.rotation.set(up * 0.6 + Math.min(1, Math.max(0, (f - 0.3) / 0.3)) * 0.9, 0, 0.2);
    if (f >= 1) { this.root.remove(this.bottle); this.bottle = null; this.setState('raise', 0.4); this.swapT = 0; }
  }
  putAway() { this.setState('away', 0); }
  bringBack() { this.setState('raise', 0.45); this.swapT = 0; }

  // ------------------------------------------------------------ pose
  pose(dt, inp, p) {
    const mdl = this.shown, def = this.def;
    this.camera.aspect = this.game.camera.aspect; this.camera.updateProjectionMatrix();
    if (!mdl || !def) return;
    // recover kicks
    this.kick += (0 - this.kick) * Math.min(1, dt * 14);
    this.kickRot += (0 - this.kickRot) * Math.min(1, dt * 12);
    this.toyPose(dt, mdl, def);
    if (mdl.slide && def.cls !== 'SHOTGUN' && !mdl.reach && !mdl.carriage) mdl.slide.position.z += (mdl.slide.userData.home.z - mdl.slide.position.z) * Math.min(1, dt * 25);
    if (this.pumpT) { // shotgun pump action
      this.pumpT += dt / 0.45;
      const k = Math.sin(Math.min(1, this.pumpT) * Math.PI);
      mdl.slide.position.z = mdl.slide.userData.home.z + k * 0.09;
      if (this.pumpT > 0.3 && !this.pumped) { this.pumped = true; this.game.audio.pump(); }
      if (this.pumpT >= 1) { this.pumpT = 0; this.pumped = false; }
    }
    // sway from look
    const look = this.game.player.lookDelta;
    this.swayV.x += (-look.x * 0.6 - this.sway.x) * Math.min(1, dt * 10);
    this.swayV.y += (look.y * 0.6 - this.sway.y) * Math.min(1, dt * 10);
    this.sway.x += this.swayV.x * dt * 8; this.sway.y += this.swayV.y * dt * 8;
    this.swayV.multiplyScalar(Math.max(0, 1 - dt * 8));
    this.sway.clampScalar(-0.06, 0.06);
    // bob
    const moving = p.onGround ? Math.min(1, p.speed2d / 4.5) : 0;
    this.bobAmt += (moving - this.bobAmt) * Math.min(1, dt * 8);
    this.bobPhase = p.stepPhase;
    const ads = this.adsT, ease = ads * ads * (3 - 2 * ads);
    const sp = this.sprintT;
    const bobMul = (1 - ease * 0.85) * (1 + sp * 0.8);
    const bx = Math.sin(this.bobPhase) * 0.014 * this.bobAmt * bobMul;
    const by = -Math.abs(Math.cos(this.bobPhase)) * 0.012 * this.bobAmt * bobMul;
    const t = performance.now() / 1000;
    const idle = (1 - ease * 0.8) * 0.004;
    // reload pose
    let rel = 0;
    if (this.state === 'reload') { const f = def.shells ? 0.5 : this.st / this.stDur; rel = Math.sin(Math.min(1, f) * Math.PI); if (def.shells) rel = 0.6; }
    const away = this.state === 'knife' ? Math.sin(Math.min(1, this.st / this.stDur) * Math.PI) : this.state === 'grenade' ? Math.sin(Math.min(1, this.st / this.stDur) * Math.PI) : this.state === 'drink' ? 1 : 0;
    const lower = 1 - this.swapT;
    const hip = new THREE.Vector3(0.15, -0.16, -0.36);
    const adsP = new THREE.Vector3(0, -mdl.sightY, -0.3);
    if (def.hands === 'pistol') { hip.set(0.12, -0.13, -0.42); adsP.z = -0.36; }
    const pos = hip.lerp(adsP, ease);
    pos.x += bx + this.sway.x * (1 - ease * 0.7) + Math.sin(t * 1.3) * idle + sp * 0.04;
    pos.y += by + this.sway.y * (1 - ease * 0.7) + Math.sin(t * 1.9) * idle - sp * 0.06 - lower * 0.35 - rel * 0.06 - away * 0.3 - (p.crouching ? 0.01 : 0) + p.landKick * 0.04;
    pos.z += this.kick + sp * 0.04;
    const holder = mdl.holder;
    if (mdl.left) { // the left hand does the work
      let y = 0, z = 0;
      if (this.state === 'reload' && !def.shells) { const f = Math.min(1, this.st / this.stDur), k = Math.sin(Math.min(1, Math.max(0, (f - 0.1) / 0.68)) * Math.PI); y = -k * 0.17; z = k * (mdl.mag ? mdl.mag.userData.home.p.z - mdl.hands.l[2] : 0.1) * 0.8; }
      else if (this.state === 'reload') { const k = Math.sin(Math.min(1, this.st / Math.max(0.01, this.stDur)) * Math.PI); y = -k * 0.09; z = k * 0.2; }
      if (def.cls === 'SHOTGUN' && mdl.slide) z += mdl.slide.position.z - mdl.slide.userData.home.z;
      mdl.left.position.set(0, y, z);
    }
    holder.position.copy(pos);
    holder.rotation.set(
      this.kickRot + sp * -0.35 + rel * -0.35 + lower * -0.6 + this.sway.y * 1.5,
      sp * 0.7 + this.sway.x * 1.5 + rel * 0.15,
      sp * 0.25 + rel * 0.6 + bx * 2 * (1 - ease));
    // muzzle flash
    if (this.flashT > 0) {
      if (this.flash.parent !== mdl.muzzle) mdl.muzzle.add(this.flash);
      this.flash.visible = true; if (this.flashSeen !== this.flashI) { this.flashSeen = this.flashI; this.flash.rotation.z = def.cls === 'FLAME' ? Math.PI * 0.5 * (Math.random() - 0.5) : Math.random() * 6.28; this.flash.scale.setScalar(({ SHOTGUN: 1.9, LMG: 1.5, LAUNCHER: 1.6, BELL: 1.7, WONDER: 1.4, BOW: 0.45, FLAME: 0.9 }[def.cls] || (def.hands === 'pistol' ? 0.95 : 1.15)) * (0.85 + Math.random() * 0.4) * (1 - ease * 0.4)); }
      this.flashLight.intensity = 2.6;
    } else { this.flash.visible = false; this.flashLight.intensity = 0; }
    for (const q of this.smokes) if (q.m.visible) { q.t += dt; const k = q.t / 0.5; q.m.position.y += dt * 0.12; q.m.position.x += q.vx * dt; q.m.scale.setScalar(0.35 + k * 0.9); const f = Math.floor(q.t * 12) % 3; q.m.material.map = this.pics.smoke[f]; q.m.material.opacity = (1 - k) * 0.5 * (1 - ease * 0.6); if (k >= 1) q.m.visible = false; }
    if (mdl.spin && this.spinV > 0.05) { mdl.slide.rotation.x -= this.spinV * dt; this.spinV *= Math.max(0, 1 - dt * 5); }
    { const on = !!mdl.scope && ease > 0.9 && this.state === 'idle'; holder.visible = !on; if (on !== this.scoped) { this.scoped = on; this.game.hud.scope?.(on); } }
    if (this.game.camera) { // camo animation
      for (const x of M.camoTex) { x.offset.y = t * 0.22; x.offset.x = Math.sin(t * 0.7) * 0.15; }
    }
  }

  /** the parts that only the toys have: a glove on a lattice, a carriage that walks, a bag that fills, a record that turns */
  toyPose(dt, mdl, def) {
    const s = mdl.slide, w = this.w, h = s?.userData.home, T = Math.floor(performance.now() / 1000 * 12) / 12;
    if (mdl.reach) { let k = 0; if (this.punchT) { this.punchT += dt / 0.42; const u = Math.min(1, this.punchT); k = (u < 0.2 ? Math.sin(u / 0.2 * 1.571) : Math.max(0, 1 - (u - 0.26) / 0.74) ** 1.6 + Math.sin(u * 26) * 0.03 * (1 - u)) * (this.punchFar ?? 1); if (u < 0.26 && u >= 0.2) k = this.punchFar ?? 1; if (u >= 1) this.punchT = 0; } s.position.z = h.z - k * mdl.reach; mdl.arm.scale.set(1 - k * 0.45, 1 - k * 0.45, 0.16 + k * 0.84 * mdl.reach / mdl.span); }
    if (mdl.carriage) { const at = this.state === 'reload' ? Math.max(0, 1 - this.st / this.stDur * 2.2) * 32 : 32 - (w.mag / def.mag) * 32; this.cx = (this.cx ?? at) + (at - (this.cx ?? at)) * Math.min(1, dt * 30); s.position.x = h.x + 0.036 - this.cx / 32 * 0.072; }
    if (mdl.bag) { this.gulp = Math.max(0, (this.gulp || 0) - dt * 3); const full = this.game.toys.belly / def.full, on = this.cool > -0.08 ? 1 : 0; s.scale.set(1 + full * 0.4 + this.gulp * 0.22 + on * Math.sin(T * 50) * 0.025, 1 + full * 0.34 + this.gulp * 0.16, 1 + full * 0.12 + on * Math.cos(T * 43) * 0.02); }
    if (mdl.puff) { this.pf = Math.max(0, (this.pf || 0) - dt * 5); if (this.cool > 0.2) this.pf = 1; s.scale.set(1 + this.pf * 0.16, 1 - this.pf * 0.3, 1 + this.pf * 0.16); }
    if (mdl.reel) { const R = this.game.toys.reel; if (R) s.rotation.x += dt * (R.z ? 9 : -22); mdl.mag.visible = !R; }
    if (mdl.deck && mdl.mag) mdl.mag.rotation.y -= dt * (this.cool > 0 ? 14 : 3.4);
    if (mdl.flip) s.rotation.x = -Math.min(1.2, this.kick * 13);
    if (mdl.round && mdl.mag && this.state !== 'reload') mdl.mag.visible = w.mag > 0 && !(this.cool > 0.2 && def.rpm < 100);
  }

  /** current spread (deg) for crosshair */
  crosshairSpread(p) {
    const def = this.def; if (!def) return 0;
    const moving = Math.min(1, p.speed2d / 4);
    return THREE.MathUtils.lerp(def.spreadHip * (1 + moving * 0.6 + (p.onGround ? 0 : 1.5)), def.spreadAds, this.adsT) + this.bloom;
  }
}
