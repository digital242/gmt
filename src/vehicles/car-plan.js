import './cab-data.js';
// The cars: what each is called (after the old stories: gods, heroes, and what carried them), what it costs, its colours and how it goes. Pure data: no rendering, no DOM.
/** Sports cars, and three to be driven slowly in. They stand in Shehzada Motors and nowhere else: nobody meets one in the traffic. flat: km/h, flat out. */
export const SPORTS = [
  { id: 'garud', name: 'Garuda', what: 'Super car', coat: 0xb8bcc0, price: 8800, accel: 14, flat: 395 }, { id: 'nadir', name: 'Ashwin', what: 'Sports coupe', coat: 0x1c5fb8, price: 7500, accel: 13, flat: 385 },
  { id: 'chandani', name: 'Chandra', what: 'Super car', coat: 0xd87a1c, price: 10000, accel: 14.4, flat: 400 }, { id: 'pahalwan', name: 'Bheem', what: 'Muscle car', coat: 0x5a2a8c, price: 6800, accel: 13.4, flat: 380 },
  { id: 'shikari', name: 'Arjun', what: 'Super car', coat: 0xc81414, price: 10200, accel: 14.6, flat: 402 }, { id: 'ghoda', name: 'Ashwamedh', what: 'Muscle car', coat: 0x14402c, price: 6600, accel: 13, flat: 380 },
  { id: 'tez', name: 'Pushpak', what: 'Super car', coat: 0xb01020, price: 11000, accel: 15, flat: 405 }, { id: 'bijli', name: 'Indra', what: 'Super car', coat: 0x7ad020, price: 11200, accel: 15, flat: 405 },
  { id: 'nawabi', name: 'Karna', what: 'Sports coupe', coat: 0x163a30, price: 7600, accel: 12.6, flat: 385 }, { id: 'vayu', name: 'Vayu', what: 'Hyper car', coat: 0xf0f0ec, price: 15800, accel: 16.4, flat: 415 },
  { id: 'mehfil', name: 'Gandharv', what: 'Sports coupe', coat: 0x7c7e82, price: 7200, accel: 12.6, flat: 382 }, { id: 'baarish', name: 'Varun', what: 'Super car', coat: 0xd8701a, price: 10500, accel: 14.6, flat: 402 },
  { id: 'toofani', name: 'Kavach', what: 'Sports coupe', coat: 0x4c5056, price: 8200, accel: 14.6, flat: 395 }, { id: 'mendhak', name: 'Angad', what: 'Sports coupe', coat: 0xb4b6b8, price: 8000, accel: 14, flat: 390 },
  { id: 'kaal', name: 'Kaalchakra', what: 'Hyper car', coat: 0x3a3c3e, price: 16800, accel: 16.4, flat: 418 }, { id: 'pathar', name: 'Meru', what: 'Rally car', coat: 0x1c4fb8, price: 7000, accel: 13.6, flat: 380 },
  { id: 'jugnu', name: 'Arun', what: 'Electric sports car', coat: 0xa81020, price: 7800, accel: 15.4, flat: 385 }, { id: 'samudra', name: 'Matsya', what: 'Grand tourer', coat: 0x12483a, price: 9200, accel: 13, flat: 390 },
  { id: 'raftar', name: 'Dhruv', what: 'Hyper car', coat: 0x202226, price: 14800, accel: 16, flat: 412 }, { id: 'chanchal', name: 'Narad', what: 'Sports coupe', coat: 0xeeeeea, price: 6800, accel: 12.8, flat: 380 },
  { id: 'zafar', name: 'Vijaya', what: 'Super car', coat: 0xf0c010, price: 11800, accel: 15, flat: 405 }, { id: 'laali', name: 'Usha', what: 'Roadster', coat: 0xa81420, price: 6000, accel: 12.6, flat: 380 },
  { id: 'saikat', name: 'Apsara', what: 'Convertible', coat: 0x8ab0d0, price: 6200, accel: 12, flat: 380 }, { id: 'agni', name: 'Agni', what: 'Formula car', coat: 0xc01018, price: 18800, accel: 27, flat: 600, solo: true },
  { id: 'takshak', name: 'Takshak', what: 'Formula car', coat: 0x15171b, price: 19600, accel: 28, flat: 600, solo: true }, { id: 'himavat', name: 'Himavat', what: 'Formula car, V12', coat: 0xf4f4f0, price: 17600, accel: 26, flat: 600, solo: true }, { id: 'divyastra', name: 'Divyastra', what: 'Formula car, electric', coat: 0xa8c4d8, price: 22000, accel: 30, flat: 600, solo: true, shut: true },
];
/** Two that nobody sells. They come to him, with a serpent on two wheels and a ship, after his second mission (scripts/blender/stealth.py). */
export const GIFTS = [{ id: 'kalki', name: 'Kalki', what: 'Stealth hyper car', coat: 0x0b0c0f, accel: 18, flat: 420 }, { id: 'jambavan', name: 'Jambavan', what: 'Desert buggy', coat: 0x0d0e10, accel: 12, top: 26, flat: 230, mud: true }];
/** What everybody else drives. often: how often one is met. */
export const STREET = [
  { id: 'vilayati', name: 'Matali', what: 'Tall cab', coats: [0x0a0b0d], often: 1.6, accel: 6.4, top: 17.5 }, { id: 'nagar', name: 'Vidur', what: 'Sedan', coats: [0x17181a, 0xd8d6ce, 0x8a8f94, 0x5a1a1e, 0x24364a], often: 5, accel: 7.2, top: 18.5 }, { id: 'golu', name: 'Bakasur', what: 'Hatchback', coats: [0x1c48c0, 0xc83a1c, 0xe8e6de, 0x3a3c3e], often: 4, accel: 7.8, top: 19 },
  { id: 'parivar', name: 'Raghukul', what: 'Family car', coats: [0x6a7884, 0x7a4a2a, 0xd8d4c8, 0x2f4a5a], often: 4, accel: 6.6, top: 17.5 }, { id: 'sardar', name: 'Bharat', what: 'SUV', coats: [0x26282c, 0xe6e4de, 0x5a1a1e, 0x3a4a34], often: 3, accel: 7.4, top: 19 },
  { id: 'fauji', name: 'Bhishma', what: 'Off-roader', coats: [0x101113, 0x4a5434, 0xb0a488], often: 1.4, accel: 8, top: 20 }, { id: 'mazdoor', name: 'Nandi', what: 'Pickup', coats: [0x1c1e20, 0xb0281e, 0x24487a, 0xb8b4a8], often: 2.4, accel: 6.6, top: 17.5 },
  { id: 'mendhaki', name: 'Mooshak', what: 'Tiny car', coats: [0xe0a020, 0x4a4c50, 0x7ab0a0, 0xc84a3a], often: 2.6, accel: 5.8, top: 15.5 }, { id: 'dibba', name: 'Airavat', what: 'Minibus', coats: [0xe8e8e4, 0x8a8f94, 0x2f5f8c], often: 2, accel: 6, top: 17 },
  { id: 'purani', name: 'Jatayu', what: 'Old estate car', coats: [0x5a3a20, 0x2f4a3a, 0xc8b890], often: 1.4, accel: 5.6, top: 16 }, { id: 'lambi', name: 'Vasuki', what: 'Limousine', coats: [0x16181c, 0xeeeeea], often: 0.4, accel: 6, top: 18 },
  { id: 'badshahi', name: 'Kuber', what: 'Luxury SUV', coats: [0x0e0f11, 0xe8e4da], often: 0.5, accel: 8, top: 20 }, { id: 'shahi', name: 'Abhimanyu', what: 'Sporty SUV', coats: [0x8a8c90, 0x17181a, 0x1c3f7a], often: 1, accel: 8.8, top: 21 }, { id: 'akash', name: 'Meghdoot', what: 'Electric SUV', coats: [0x5a6068, 0xe8eaec, 0x2a5a6a], often: 1.6, accel: 9, top: 20 },
];
/** Names the rest of the game has always used, and the body each now has. */
export const BODIES = { hatch: { car: 'chhota', coats: [0x2a4ab0, 0xb8322a, 0xd8d4c8, 0x8c8f92, 0x2f5a44, 0xc98a2a] }, taxi: { car: 'kaali', coats: [0xffffff] }, police: { car: 'nagar', coats: [0xffffff] }, saloon: { car: 'safed', coats: [0x0c0d10, 0xc8c8c4, 0x5a1a1e, 0x24364a, 0x8a8478] }, jeep: { car: 'jangli', coats: [0x3a4a34, 0x2c2e32, 0xb0a488, 0x7a2a1c] } };
export const isSport = (kind) => SPORTS.some((q) => q.id === kind);
