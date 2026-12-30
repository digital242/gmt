// Where vehicles and helmets are sold: four open shops on the first avenue of Kharghar, one across the road from the other.
// Pure data: no rendering, no DOM.
import { GIFTS, SPORTS } from '../vehicles/car-plan.js';
import { MACHINES, SERPENT } from '../vehicles/machines.js';
import { BOOK, LEN, LINE, START, onLap } from './circuit-plan.js';
import { KERB } from './metro-plan.js';

const Y = KERB + 0.06;
/** front: the wall that is open to the avenue. dir: 1 when you walk in towards +z. x0..x1, z0..z1: the hall itself. */
export const ROOMS = {
  motors: { id: 'motors', name: 'Shehzada Motors', owner: 'Shehzad', x0: 2451.4, x1: 2480, z0: 51.4, z1: 69.4, dir: 1, front: 51.4, top: 4.7, y: Y, bay: { z: 45.6, yaw: -Math.PI / 2, xs: [2465, 2458, 2472, 2452, 2478] }, seller: { x: 2465.7, z: 66.6, yaw: Math.PI }, sign: 'SHEHZADA MOTORS', bg: '#17120c', fg: '#f0c050', says: ['Viraj! My brother! We used to draw these in the dust, remember? Now look. All of them, real.', 'Money can buy happiness. It says so on my wall, and I painted that wall myself.', 'You came in on foot. No friend of mine goes out of here on foot.', 'Do not touch the paint. All right, you may. Only you.', 'Four hundred, flat out. Take her where the road is long, and come back in one piece, brother.'] },
  cycles: { id: 'cycles', name: 'Toofani Two-Wheelers', owner: 'Bunty', x0: 2451.4, x1: 2480, z0: 12.6, z1: 28.6, dir: -1, front: 28.6, top: 4.4, y: Y, bay: { z: 34.4, yaw: Math.PI / 2, xs: [2466, 2462, 2470, 2458, 2474] }, seller: { x: 2465.7, z: 15.2, yaw: 0 }, sign: 'TOOFANI TWO-WHEELERS', bg: '#7a1414', fg: '#fff2d8', says: ['Viraj, my friend! For you the tea is free. The bikes are not, I have a mother.', 'A bike is a horse that remembers.', 'Buy a helmet next door first. The man with the whistle is not joking.', 'The yellow one is my wife’s favourite. She is not for sale. The scooter is.', 'That long one is a chopper. You do not steer it. You make suggestions.', 'Four wheels, no roof. It is called Gainda, and it goes where a rhinoceros would.'] },
  wear: { id: 'wear', tailor: true, name: 'Raat Tailors', x0: 2480, x1: 2508.6, z0: 51.4, z1: 69.4, dir: 1, front: 51.4, top: 4.4, y: Y, seller: { x: 2494.3, z: 67.4, yaw: Math.PI }, sign: 'RAAT TAILORS', bg: '#141012', fg: '#e8b84a', says: [''] },
  helmets: { id: 'helmets', name: 'Head Office', owner: 'Pinky', x0: 2480, x1: 2508.6, z0: 18.6, z1: 28.6, dir: -1, front: 28.6, top: 4.2, y: Y, seller: { x: 2494.3, z: 20.6, yaw: 0 }, sign: 'HEAD OFFICE: HELMETS', bg: '#1f3f5f', fg: '#ffffff', says: ['It is you! Sit, sit. You have one head, and I am fond of it. I have forty-one helmets. Think about it.', 'He will stop you at the crossing. He always stops them at the crossing.', 'I put in a second one, for whoever sits behind you. No charge. I am a romantic.'] },
};
/** Where a car stands in the hall: two deep on either side of the way to the seller, all of them looking at it. */
export const BAYS = [2454.1, 2460.15, 2471.25, 2477.3].flatMap((x, c) => Array.from({ length: 6 }, (_, i) => ({ x, z: 53.7 + i * 2.9, yaw: c < 2 ? Math.PI / 2 : -Math.PI / 2 })));
/** Everything he can own besides the Bijlee. from: which room sells it, or how else it is come by. */
export const FLEET = [
  { id: 'chameli', kind: 'scooter', k: 1, name: 'Chameli', what: 'Scooter', price: 900, from: 'cycles', x: 2453.4, z: 25.2, yaw: 0.4 },
  { id: 'cheetah', kind: 'super', k: 3, name: 'Cheetah', what: 'Super bike', price: 2400, from: 'cycles', x: 2458.8, z: 25.2, yaw: 0.4 },
  { id: 'toofan', kind: 'super', k: 0, name: 'Toofan', what: 'Super bike', price: 2800, from: 'cycles', x: 2469.9, z: 25.2, yaw: -0.4 },
  { id: 'baaz', kind: 'super', k: 2, name: 'Baaz', what: 'Super bike', price: 3400, from: 'cycles', x: 2472.6, z: 25.2, yaw: -0.4 },
  { id: 'shola', kind: 'super', k: 5, name: 'Shola', what: 'Super bike', price: 4200, from: 'cycles', x: 2461.5, z: 25.2, yaw: 0.4 },
  { id: 'vajra', kind: 'super', k: 4, name: 'Vajra', what: 'Super bike', price: 5500, from: 'cycles', x: 2475.3, z: 25.2, yaw: -0.4 },
  { id: 'maharaja', kind: 'vintage', k: 1, name: 'Maharaja', what: 'Vintage car', price: 7500, from: 'motors', x: 2454.1, z: 53.7, yaw: Math.PI / 2 },
  ...SPORTS.filter((q) => !q.solo).map((q, i) => ({ id: q.id, kind: q.id, k: 0, name: q.name, what: q.what, price: q.price, from: 'motors', ...BAYS[i + 1] })), ...SPORTS.filter((q) => q.solo).map((q, i) => ({ id: q.id, kind: q.id, k: 0, name: q.name, what: q.what, price: q.price, from: 'motors', x: i % 2 ? 2467.3 : 2464.1, z: i < 2 ? 61.2 : 55.3, yaw: Math.PI })),
  { id: 'titli', kind: 'scooter', k: 0, name: 'Titli', what: 'Scooter', from: 'iqbal', x: 26.8, z: 38.2, yaw: -Math.PI / 2 + 0.35 },
  { id: 'nawab', kind: 'vintage', k: 0, name: 'Nawab', what: 'Vintage car', from: 'begum', x: -35.4, z: 60, yaw: 0 },
  { id: 'naagin', kind: 'super', k: 1, name: 'Naagin', what: 'Super bike', from: 'race', x: BOOK.x + 3.4, z: BOOK.z - 1.2, yaw: Math.PI },
  ...[['chutki', 2456.1, 25.2, 0.4], ['pagdandi', 2478.0, 25.2, -0.4], ['cutting', 2453.4, 21.3, 0.4], ['bindaas', 2456.1, 21.3, 0.4], ['akhada', 2458.8, 21.3, 0.4], ['dhool', 2461.5, 21.3, 0.4], ['kachcha', 2469.9, 21.3, -0.4], ['thakur', 2472.6, 21.3, -0.4], ['gainda', 2475.3, 21.3, -0.4], ['maharathi', 2478.0, 21.3, -0.4], ['himgiri', 2453.4, 17.4, 0.4], ['lambardar', 2456.1, 17.4, 0.4], ['musafir', 2458.8, 17.4, 0.4], ['dabdaba', 2461.5, 17.4, 0.4], ['yatri', 2469.9, 17.4, -0.4]].map(([id, x, z, yaw]) => { const q = MACHINES.find((o) => o.id === id); return { id, kind: id, k: 0, name: q.name, what: q.what, price: q.price, from: 'cycles', x, z, yaw }; }),
];
/** The four black ones: on the square by the garage, and at the end of a jetty. They are nowhere to be seen until they are his. */
export const DREAMS = [{ ...GIFTS[0], x: 17.6, z: 30.4, yaw: -Math.PI / 2 }, { ...GIFTS[1], x: 17.2, z: 26.6, yaw: -Math.PI / 2 }, { ...SERPENT, x: 23.4, z: 30.6, yaw: -Math.PI / 2 }, { id: 'makara', name: 'Makara', what: 'Super yacht', x: 0, z: 377, yaw: Math.PI / 2 }].map(({ id, name, what, x, z, yaw }) => ({ id, kind: id, k: 0, name, what, from: 'gift', x, z, yaw }));
FLEET.push(...DREAMS);
/** Two cars had other names once; an older save still calls them that. */
export const NOW = (id) => ({ rudra: 'garud', aandhi: 'nadir' })[id] ?? id;
export const piece = (id) => FLEET.find((q) => q.id === NOW(id));
/** Helmets: on the counter in the middle of the shop, a row of three. */
export const HELMETS = [{ id: 'plain', name: 'the white one', price: 150, x: 2490.6 }, { id: 'night', name: 'the black and gold one', price: 300, x: 2494.3 }, { id: 'tiger', name: 'the tiger', price: 450, x: 2498 }].map((q) => ({ ...q, z: 24, y: Y + 1.02 }));
/** Where the officers stand: a corner of a crossing, and one who watches the road out of Dheradhun. at: which way he faces. */
export const OFFICERS = [
  { x: 172, z: 32.9, yaw: 0, name: 'the east gate', y: null }, { x: 2448.6, z: 31.4, yaw: 0.8, name: 'the first crossing' }, { x: 2528.6, z: 48.6, yaw: Math.PI + 0.8, name: 'the second crossing' }, { x: 2608.6, z: 111.4, yaw: 0.8, name: 'the Herald corner' }, { x: 2671.4, z: 48.6, yaw: Math.PI - 0.8, name: 'the park corner' }, { x: 2671.4, z: -48.6, yaw: -0.8, name: 'the north side' }, { x: 2511.4, z: 191.4, yaw: -0.8, name: 'the south side' },
];
/** The race for the Naagin: once round the circuit on two wheels, every gate in turn. */
export const RACE = { x: BOOK.x, z: BOOK.z, yaw: BOOK.yaw, time: 150, start: START, gates: Array.from({ length: 16 }, (_, i) => { const q = onLap(LINE + (i + 1) * (LEN / 16) - 0.5); return [q.x, q.z]; }) };
export const inRoom = (p, r, m = 0) => p.x > r.x0 - m && p.x < r.x1 + m && p.z > r.z0 - m && p.z < r.z1 + m && p.y < r.top;
/** Commuter bikes and scooters left at the kerb while their people are somewhere else. kind: the tenth-part of vehicles/commuters.js. */
export const LEFT = [[2454, 47.6, 1.2], [2497, 47.7, 1.8], [2529.5, 7, 0.3], [2557, 32.2, -1.4], [2608.4, 62, 0.2], [2550, 111.8, 1.5], [2511.6, 148, -0.2], [2622, 128.3, 1.7], [2688.5, 84, 0.1], [2591.6, -72, 0.2], [2540, -32.2, 1.4], [2647, 112, -1.6], [-30.5, -58, 0], [-30.6, 101, 3.1], [-107.9, -60, 0.1], [4.9, -52, 3], [-4.9, 100, 0.1], [107.9, 62, 3.1], [60, 38.7, 1.55], [-62, 38.7, -1.55], [58, -38.7, 1.6], [-107.9, 84, 0]].map(([x, z, yaw], i) => ({ x, z, yaw, i: (i * 7) % 10, k: (i * 3 + 1) % 4 }));
