// DEAD SHIFT — the four places you can work a night. The old picture house is built by map.js and keeps its own job.
import flat from './flat.js';
import zone from './zone.js';
import silo from './silo.js';

export const HOUSE = {
  id: 'orpheum', name: 'The Orpheum', line: 'A picture house with a second one dug under the stage.',
  shots: [
    { a: [45.2, 1.45, 60.6], b: [43.6, 1.6, 57.2], la: [42.2, 1.9, 44], lb: [42, 2.3, 43], z: 'a' },
    { a: [42, 3.6, 21], b: [42, 2.9, 17.2], la: [42, 3.4, 8], lb: [42, 4.0, 8], z: 'c' },
    { a: [66.5, 2.6, 37], b: [67.2, 1.9, 43.5], la: [70, 1.8, 48], lb: [62.5, 1.5, 48], z: 'e' },
    { a: [19, 2.4, 55], b: [20.5, 1.7, 45], la: [27, 1.5, 38], lb: [27, 1.5, 38], z: 'd' },
    { a: [42, 1.7, 39], b: [42, 1.6, 30], la: [42, 1.6, 20], lb: [42, 2.4, 10], z: 'b' },
  ],
};
export const MAPS = [flat, zone, silo, HOUSE].filter(Boolean);
export const mapOf = (id) => MAPS.find((m) => m.id === id) || flat;
