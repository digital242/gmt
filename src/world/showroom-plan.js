// Where vehicles and helmets are sold: four open shops on the first avenue of Kharghar, one across the road from the other.
// Pure data: no rendering, no DOM.
import { KERB } from './metro-plan.js';

const Y = KERB + 0.06;
/** front: the wall that is open to the avenue. dir: 1 when you walk in towards +z. x0..x1, z0..z1: the hall itself. */
export const ROOMS = {
  motors: { id: 'motors', name: 'Shehzada Motors', x0: 691.4, x1: 720, z0: 51.4, z1: 69.4, dir: 1, front: 51.4, top: 4.7, y: Y, bay: { z: 45.6, yaw: -Math.PI / 2, xs: [705, 698, 712, 692, 718] }, seller: { x: 705.7, z: 66.6, yaw: Math.PI }, sign: 'SHEHZADA MOTORS', bg: '#17120c', fg: '#f0c050', says: ['Do not touch the paint. Touch the price first.', 'Vintage is only old with a better story.', 'You came in on foot. Nobody goes out of here on foot.'] },
  cycles: { id: 'cycles', name: 'Toofani Two-Wheelers', x0: 691.4, x1: 720, z0: 12.6, z1: 28.6, dir: -1, front: 28.6, top: 4.4, y: Y, bay: { z: 34.4, yaw: Math.PI / 2, xs: [706, 702, 710, 698, 714] }, seller: { x: 705.7, z: 15.2, yaw: 0 }, sign: 'TOOFANI TWO-WHEELERS', bg: '#7a1414', fg: '#fff2d8', says: ['A bike is a horse that remembers.', 'Buy a helmet next door first. The man with the whistle is not joking.', 'The yellow one is my wife’s favourite. She is not for sale. The scooter is.'] },
  wear: { id: 'wear', tailor: true, name: 'Raat Tailors', x0: 720, x1: 748.6, z0: 51.4, z1: 69.4, dir: 1, front: 51.4, top: 4.4, y: Y, seller: { x: 734.3, z: 67.4, yaw: Math.PI }, sign: 'RAAT TAILORS', bg: '#141012', fg: '#e8b84a', says: [''] },
  helmets: { id: 'helmets', name: 'Head Office', x0: 720, x1: 748.6, z0: 18.6, z1: 28.6, dir: -1, front: 28.6, top: 4.2, y: Y, seller: { x: 734.3, z: 20.6, yaw: 0 }, sign: 'HEAD OFFICE: HELMETS', bg: '#1f3f5f', fg: '#ffffff', says: ['You have one head. I have forty-one helmets. Think about it.', 'He will stop you at the crossing. He always stops them at the crossing.', 'I put in a second one, for whoever sits behind you. No charge. I am a romantic.'] },
};
/** Everything he can own besides the Bijlee. from: which room sells it, or how else it is come by. */
export const FLEET = [
  { id: 'chameli', kind: 'scooter', k: 1, name: 'Chameli', what: 'Scooter', price: 900, from: 'cycles', x: 696.2, z: 19.2, yaw: 0.7 },
  { id: 'cheetah', kind: 'super', k: 3, name: 'Cheetah', what: 'Super bike', price: 2400, from: 'cycles', x: 701, z: 24.2, yaw: 0.35 },
  { id: 'toofan', kind: 'super', k: 0, name: 'Toofan', what: 'Super bike', price: 2800, from: 'cycles', x: 710.6, z: 24.2, yaw: -0.35 },
  { id: 'baaz', kind: 'super', k: 2, name: 'Baaz', what: 'Super bike', price: 3200, from: 'cycles', x: 715.4, z: 24.2, yaw: -0.6 },
  { id: 'shola', kind: 'super', k: 5, name: 'Shola', what: 'Super bike', price: 3600, from: 'cycles', x: 696.2, z: 24.2, yaw: 0.6 },
  { id: 'vajra', kind: 'super', k: 4, name: 'Vajra', what: 'Super bike', price: 4500, from: 'cycles', x: 715.4, z: 19.2, yaw: -0.7 },
  { id: 'rudra', kind: 'racer', k: 0, name: 'Rudra', what: 'Super car', price: 6500, from: 'motors', x: 697.4, z: 58.2, yaw: Math.PI - 0.55 },
  { id: 'aandhi', kind: 'racer', k: 1, name: 'Aandhi', what: 'Super car', price: 8000, from: 'motors', x: 714, z: 58.2, yaw: Math.PI + 0.55 },
  { id: 'maharaja', kind: 'vintage', k: 1, name: 'Maharaja', what: 'Vintage car', price: 5000, from: 'motors', x: 705.7, z: 60, yaw: Math.PI },
  { id: 'titli', kind: 'scooter', k: 0, name: 'Titli', what: 'Scooter', from: 'iqbal', x: 26.8, z: 38.2, yaw: -Math.PI / 2 + 0.35 },
  { id: 'nawab', kind: 'vintage', k: 0, name: 'Nawab', what: 'Vintage car', from: 'begum', x: -35.4, z: 60, yaw: 0 },
  { id: 'naagin', kind: 'super', k: 1, name: 'Naagin', what: 'Super bike', from: 'race', x: 935, z: 208.6, yaw: -Math.PI / 2 },
];
export const piece = (id) => FLEET.find((q) => q.id === id);
/** Helmets: on the counter in the middle of the shop, a row of three. */
export const HELMETS = [{ id: 'plain', name: 'the white one', price: 150, x: 730.6 }, { id: 'night', name: 'the black and gold one', price: 300, x: 734.3 }, { id: 'tiger', name: 'the tiger', price: 450, x: 738 }].map((q) => ({ ...q, z: 24, y: Y + 1.02 }));
/** Where the officers stand: a corner of a crossing, and one who watches the road out of Dheradhun. at: which way he faces. */
export const OFFICERS = [
  { x: 172, z: 32.9, yaw: 0, name: 'the east gate', y: null }, { x: 688.6, z: 31.4, yaw: 0.8, name: 'the first crossing' }, { x: 768.6, z: 48.6, yaw: Math.PI + 0.8, name: 'the second crossing' }, { x: 848.6, z: 111.4, yaw: 0.8, name: 'the Herald corner' }, { x: 911.4, z: 48.6, yaw: Math.PI - 0.8, name: 'the park corner' }, { x: 911.4, z: -48.6, yaw: -0.8, name: 'the north side' }, { x: 751.4, z: 191.4, yaw: -0.8, name: 'the south side' },
];
/** The race for the Naagin: once round the outside of the city, every gate in turn. */
export const RACE = { x: 930, z: 203, yaw: Math.PI / 2, time: 105, start: { x: 928, z: 201.8 }, gates: [[1000, 200], [1000, 120], [1000, 40], [1000, -40], [1000, -120], [920, -120], [840, -120], [760, -120], [680, -120], [680, -40], [680, 40], [680, 120], [680, 200], [760, 200], [840, 200], [920, 200]] };
export const inRoom = (p, r, m = 0) => p.x > r.x0 - m && p.x < r.x1 + m && p.z > r.z0 - m && p.z < r.z1 + m && p.y < r.top;
/** Commuter bikes and scooters left at the kerb while their people are somewhere else. kind: the tenth-part of vehicles/commuters.js. */
export const LEFT = [[694, 47.6, 1.2], [737, 47.7, 1.8], [769.5, 7, 0.3], [797, 32.2, -1.4], [848.4, 62, 0.2], [790, 111.8, 1.5], [751.6, 148, -0.2], [862, 128.3, 1.7], [928.5, 84, 0.1], [831.6, -72, 0.2], [780, -32.2, 1.4], [887, 112, -1.6], [-30.5, -58, 0], [-30.6, 101, 3.1], [-107.9, -60, 0.1], [4.9, -52, 3], [-4.9, 100, 0.1], [107.9, 62, 3.1], [60, 38.7, 1.55], [-62, 38.7, -1.55], [58, -38.7, 1.6], [-107.9, 84, 0]].map(([x, z, yaw], i) => ({ x, z, yaw, i: (i * 7) % 10, k: (i * 3 + 1) % 4 }));
