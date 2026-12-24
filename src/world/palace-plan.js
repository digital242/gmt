// Inside the palace: five rooms cut into the rock behind the door, in the same coordinates as everything else. Pure data: no
// rendering, no DOM. You walk in from the terrace; nothing is loaded and nothing is swapped.
//   The hall of names, two storeys of them; the counting house to the west; the drowned room to the east; the landing; and,
//   over the door, behind the lattice, the room she sings in.
const box = (x0, x1, z0, z1, y0, y1, more) => ({ x0, x1, z0, z1, y0, y1, ...more });
export const F = -46, UP = -38, HERS = -29.5, STEP = 0.42;
/** The solid block the rooms are cut out of. */
export const HOUSE = box(-58, 58, -488, -462, F, -14);
export const ROOMS = [
  box(-3, 3, -463.4, -462, F, F + 9, { id: 'gate', hue: 0xc4a78a }),
  box(-12, 12, -487, -463.4, F, -31, { id: 'hall', hue: 0x6f8a7c }), box(-12, 12, -487, -475, -31, -20.5, { id: 'shaft', hue: 0x6f8a7c }),
  box(9.4, 12, -475, -463.4, -31, -22, { id: 'east stair', hue: 0x7f9488 }), box(-12, -9.4, -475, -463.4, -31, -22, { id: 'west stair', hue: 0x7f9488 }),
  box(-13.6, -12, -467.2, -464.2, F, F + 4.4, { id: 'west way', hue: 0xb89a7c }), box(-44, -13.6, -486, -464, F, F + 7.6, { id: 'counting', hue: 0xb07a48 }),
  box(12, 13.6, -467.2, -464.2, F, F + 4.4, { id: 'east way', hue: 0xb89a7c }), box(13.6, 44, -486, -464, F, F + 9, { id: 'drowned', hue: 0x5f9a92 }),
  box(-8.6, 8.6, -474, -463.4, HERS, -23.6, { id: 'hers', hue: 0x8c4038, m: 'plaster' }), box(8.6, 9.4, -466.2, -464.6, HERS, HERS + 2.7, { id: 'her door', hue: 0xc4a78a }), box(-9.4, -8.6, -466.2, -464.6, HERS, HERS + 2.7, { id: 'her other door', hue: 0xc4a78a }),
  box(-3, 3, -463.4, -462, -29, -25.6, { id: 'her window', hue: 0xc4a78a }),
];
/** The pool in the drowned room: how deep, how full, and how low it goes. */
export const POOL = { ...box(18, 41, -482.5, -467.5, -52, F), bed: -52, full: F - 0.35, low: -52.5 };
/** The way out of the water: steps along its west side. */
export const DIP = { x0: 18, x1: 20.2, z: -467.5, n: 15, rise: 0.4 };
/** The stair that lies in the floor of the hall until the water lets go of it. */
export const RISER = { x: 0, half: 2.5, z: -467.8, n: 20, rise: 0.4 };
export const SLUICE = { x: 43.4, z: -475, y: F, stand: { x: 42.2, z: -475, y: F } };
/** Flights and decks, for the same lists as everybody else’s. */
export const FLIGHTS3 = [-10.7, 10.7].map((x) => ({ x, z: -476.2, dx: 0, dz: 1, n: 20, from: UP, to: HERS, half: 1.3 }));
export const DECKS3 = [box(-12, 12, -487, -476.2, 0, 0, { y: UP, thick: 0.6 }), box(9.4, 12, -467.8, -463.4, 0, 0, { y: HERS, thick: 0.5 }), box(-12, -9.4, -467.8, -463.4, 0, 0, { y: HERS, thick: 0.5 })];
export const DESK = { x: -38.4, z: -475, y: F, clerk: { x: -40, z: -475, yaw: Math.PI / 2 }, book: { x: -34.6, z: -479.2 } };
export const LANDING = { x: 0, z: -481.6, y: UP };
export const HERSPOT = { window: { x: 0.2, z: -464.5, y: HERS, yaw: 0 }, asha: { x: -0.85, z: -468.4, y: HERS }, hero: { x: 0.85, z: -468.4, y: HERS } };
/** One pair for every birthday she was not there for. */
export const SHOES = { n: 24, x0: -7.2, x1: 7.2, z: -473.45, y: HERS + 0.52 };
export const roomAt = (x, y, z, e = 0) => ROOMS.find((r) => x > r.x0 - e && x < r.x1 + e && z > r.z0 - e && z < r.z1 + e && y > r.y0 - 0.6 && y < r.y1 + e) ?? null;
/** Is this inside the house at all? */
export const housed = (x, y, z) => z < -462.3 && Math.abs(x) < 58 && y > -53 && !!(roomAt(x, y, z, 0.2) || (x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1));
const NAMES3 = { gate: 'The door of the palace', hall: 'The hall of names, in the palace', shaft: 'The hall of names, in the palace', counting: 'The counting house, in the palace', 'west way': 'The counting house, in the palace', drowned: 'The drowned room, in the palace', 'east way': 'The drowned room, in the palace', hers: 'Her room, at the top of the palace' };
export const roomName = (p) => { const r = roomAt(p.x, p.y + 0.5, p.z, 0.3); return r ? (r.id === 'hall' && p.y > UP - 1 ? 'The landing, in the palace' : r.id === 'shaft' ? 'The landing, in the palace' : NAMES3[r.id] ?? 'The upper stair, in the palace') : p.x > POOL.x0 ? NAMES3.drowned : 'The palace'; };

// ---------------------------------------------------------------- light
const AMBER = 0xffb25c, RED = 0xff5a36, TEAL = 0x35d6c0, WARM = 0xffcf8a;
export const LAMPS3 = [];
{
  const put = (kind, x, y, z, c, r = 8, k = 1, more = {}) => LAMPS3.push({ kind, x, y, z, c, r, k, inside: true, ...more });
  for (const s of [-1, 1]) { for (const z of [-470.5, -474.6]) put('hang', s * 4.6, F + 5.4, z, AMBER, 10, 1.4); put('hang', s * 8.2, F + 5, -465.6, WARM, 9, 1.2); for (const z of [-479, -484.6]) put('hang', s * 6.6, F + 4.6, z, s < 0 ? RED : AMBER, 9, 1.1); put('hang', s * 10.9, HERS + 3.6, -465.4, AMBER, 8, 1.2); put('hang', s * 10.7, UP + 7.4, -472, WARM, 9, 1.1); }
  for (const [x, z, y] of [[-5, -478.6, -31.2], [5, -478.6, -31.2], [-8.4, -484.4, -27.6], [8.4, -484.4, -27.6], [0, -485, -30], [0, -480.6, -25.4]]) put('chain', x, y, z, x ? AMBER : TEAL, 14, 1.7);
  for (const x of [-40, -33, -26, -19]) for (const z of [-470, -480]) put('hang', x, F + 4.2, z, (x + z) % 4 ? AMBER : WARM, 10, 1.35); put('hang', DESK.x, F + 2.9, -473.6, WARM, 7, 1.2);
  for (const [x, z] of [[16, -470], [16, -480], [42.5, -470], [42.5, -480], [29.5, -466], [29.5, -484]]) put('hang', x, F + 4.4, z, TEAL, 11, 1.2); for (const [x, z] of [[24, -472], [35, -478], [35, -471], [24, -479]]) put('teal', x, F - 3.4, z, TEAL, 9, 1); put('hang', 42.6, F + 3, -475, AMBER, 8, 1.3);
  put('chain', 0, HERS + 4.1, -469, WARM, 11, 1.25); for (const s of [-1, 1]) { put('hang', s * 6.4, HERS + 3.2, -466.4, AMBER, 8, 1); put('hang', s * 5.4, HERS + 2.9, -472.4, AMBER, 7.5, 1.15); } put('hang', 2.6, HERS + 3.5, -464.6, TEAL, 7, 1); put('none', 0.2, HERS + 1.9, -467, WARM, 7, 1.15); put('none', -4, HERS + 2, -472, AMBER, 7, 0.8); put('none', 4, HERS + 2, -472, AMBER, 7, 0.8);
}
