// More to ride, beyond the Bijlee, the super bikes and what people go to work on. Pure data: no rendering, no DOM.
/** Fifteen more kinds to own: what each is called, what it is, its colours, what it costs, and how it goes. */
export const MACHINES = [
  { id: 'chutki', name: 'Chutki', what: 'Moped', coats: [0xb81c1c, 0x1f5f8c, 0x2f6a3f], price: 450, accel: 3.8, top: 11, steer: 0.74, flat: 55 },
  { id: 'cutting', name: 'Cutting', what: 'Cafe racer', coats: [0xb01c1c, 0x17181a, 0xc8c8c4], price: 1600, accel: 9.6, top: 24, steer: 0.58, flat: 165 },
  { id: 'bindaas', name: 'Bindaas', what: 'Brat', coats: [0xb4532a, 0xc4c6c8, 0x24262a], price: 1700, accel: 9.8, top: 24, steer: 0.58, flat: 165 },
  { id: 'akhada', name: 'Akhada', what: 'Tracker', coats: [0xc8501c, 0xe8e6e0, 0x1c3f7a], price: 1800, accel: 10, top: 24, steer: 0.62, flat: 160 },
  { id: 'kachcha', name: 'Kachcha', what: 'Scrambler', coats: [0x34402c, 0x8a4a1c, 0xd8a81c], price: 1900, accel: 9.4, top: 23, steer: 0.62, flat: 155, mud: true },
  { id: 'pagdandi', name: 'Pagdandi', what: 'Trail bike', coats: [0xc81c1c, 0x1c4fc8], price: 1300, accel: 9.4, top: 17, steer: 0.72, flat: 100, mud: true },
  { id: 'dhool', name: 'Dhool', what: 'Dirt bike', coats: [0x2fae2f, 0xe0601c, 0x1c4fc8], price: 1700, accel: 10.6, top: 21, steer: 0.68, flat: 135, mud: true },
  { id: 'gainda', name: 'Gainda', what: 'Quad', coats: [0x26282b, 0x9a1c1c, 0x4a5a34], price: 2600, accel: 8.2, top: 18, steer: 0.6, flat: 95, mud: true, quad: true },
  { id: 'thakur', name: 'Thakur', what: 'Bobber', coats: [0x4a4c50, 0x17181a, 0x7a1c1c], price: 2200, accel: 9.2, top: 23, steer: 0.54, flat: 160, long: true },
  { id: 'maharathi', name: 'Maharathi', what: 'Cruiser', coats: [0x101114, 0x5a1418, 0x24344a], price: 3000, accel: 9.4, top: 24, steer: 0.5, flat: 175, long: true },
  { id: 'lambardar', name: 'Lambardar', what: 'Chopper', coats: [0xe8e4da, 0x17181a, 0x7a1c1c], price: 3600, accel: 9, top: 23, steer: 0.44, flat: 160, long: true },
  { id: 'dabdaba', name: 'Dabdaba', what: 'Power cruiser', coats: [0x9a1418, 0x2a2c30], price: 3900, accel: 12.6, top: 28, steer: 0.5, flat: 230, long: true },
  { id: 'himgiri', name: 'Himgiri', what: 'Adventure bike', coats: [0x1c3f8c, 0x3a3c3e, 0xb8261c], price: 3300, accel: 10.4, top: 26, steer: 0.56, flat: 195, mud: true },
  { id: 'musafir', name: 'Musafir', what: 'Sports tourer', coats: [0x1c1e22, 0x24508c], price: 3800, accel: 12, top: 29, steer: 0.52, flat: 235 },
  { id: 'yatri', name: 'Yatri', what: 'Tourer', coats: [0xa81420, 0x101114], price: 4600, accel: 9.8, top: 26, steer: 0.46, flat: 200, long: true },
];
/** Not in any shop: it was sent to him. */
export const SERPENT = { id: 'sheshnag', name: 'Sheshnag', what: 'Stealth super bike', coats: [0x0b0c0f], accel: 17, top: 34, steer: 0.5, flat: 320, fierce: true };
export const RIDES = [...MACHINES, SERPENT];
export const machine = (id) => RIDES.find((q) => q.id === id);
