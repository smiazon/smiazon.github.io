// DEAD SHIFT — the places you can work a night.
import flat from './flat.js';
import lower from './lower.js';

export const MAPS = [flat, lower];
const WERE = { zone: lower, metro: lower, bones: lower }; // three places that have grown into one: an old setting still finds it
export const mapOf = (id) => MAPS.find((m) => m.id === id) || WERE[id] || flat;
