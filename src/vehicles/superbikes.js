// Six super bikes: three folded like paper, one built for the track, two that wear nothing at all. Shapes and names of our own; nobody's
// trademark. Their shapes come from scripts/blender/bikes.py.
import { makeMachine } from './bikes.js';

export const SUPERS = [
  { name: 'Toofan', coat: 0xc81a14 },
  { name: 'Naagin', coat: 0x0d1411 },
  { name: 'Baaz', coat: 0x1740a8 },
  { name: 'Cheetah', coat: 0xf2b400 },
  { name: 'Vajra', coat: 0xf2f0ea },
  { name: 'Shola', coat: 0xf0560e },
];
export const makeSuper = (k = 0) => { const P = SUPERS[k % SUPERS.length]; return makeMachine(P.name.toLowerCase(), P.coat, { name: P.name, plate: `KH ${7000 + k * 7}` }); };
