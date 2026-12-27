// DEAD SHIFT — the places you can work a night.
import flat from './flat.js';
import zone from './zone.js';
import metro from './metro.js';
import bones from './bones.js';

export const MAPS = [flat, zone, metro, bones];
export const mapOf = (id) => MAPS.find((m) => m.id === id) || flat;
