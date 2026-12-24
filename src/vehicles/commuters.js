// Ten machines that people go to work on: five motorbikes and five scooters, in four colours each. Honest shapes, modest engines.
// Shapes and names of our own; nobody's trademark. They come from scripts/blender/bikes.py. All five of a family have their
// seat, pegs and grips in the same place, so that anybody can ride any of them.
import { makeMachine, seatOf } from './bikes.js';
import { BIKES } from './bike-data.js';
import { SEATS, lettering, place } from './models.js';
import { SPEC } from './vehicle.js';

export const COMMUTERS = [
  { id: 'saathi', name: 'Saathi', what: 'commuter bike', coats: [0x17181c, 0x8c1a1e, 0x1f3f7a, 0x3a3c3e] },
  { id: 'tarang', name: 'Tarang', what: 'commuter bike', coats: [0xb01c1c, 0x1a5a8c, 0x17181c, 0xd07a1a] },
  { id: 'gwala', name: 'Gwala', what: 'milkman’s bike', coats: [0x2f5a3a, 0x5a2a1c, 0x24364a, 0x4a4a44] },
  { id: 'raftaar', name: 'Raftaar', what: 'commuter bike', coats: [0x1c1d21, 0xc8321e, 0xe8e6de, 0x2a4ab0] },
  { id: 'sipahi', name: 'Sipahi', what: 'old soldier of a bike', coats: [0x3f4a30, 0x17181c, 0x6a1c1e, 0x9a8a62] },
  { id: 'gulab', name: 'Gulab', what: 'scooter', scooter: true, coats: [0xd8607a, 0xe8d8c4, 0x7a9ab8, 0x9a2a3a] },
  { id: 'nimbu', name: 'Nimbu', what: 'scooter', scooter: true, coats: [0xd8d03a, 0x3aa88a, 0xf0f0ea, 0xe0803a] },
  { id: 'bijuri', name: 'Bijuri', what: 'electric scooter', scooter: true, coats: [0xeef0f0, 0x202226, 0x2a8a9a, 0xb8c4c8] },
  { id: 'dabba', name: 'Dabba', what: 'delivery scooter', scooter: true, coats: [0xb8281e, 0x1f6a4a, 0xe08a1c, 0x2f4f8c] },
  { id: 'masti', name: 'Masti', what: 'scooter', scooter: true, coats: [0x2a4ab8, 0xc82a5a, 0x17181c, 0x7ab82a] },
];
const FAST = new Set(['tarang', 'raftaar']);
/** white: bare white and drawn lightly, so that a copy can be given any colour. */
export function makeCommuter(i, k = 0, white = false) {
  const P = COMMUTERS[i], v = makeMachine(P.id, white ? null : P.coats[k % 4], { lo: white || null, name: P.name, plate: white ? null : `KH ${4000 + ((i * 611 + k * 137) % 5999)}` });
  if (!white && P.id === 'dabba') for (const s of [1, -1]) v.body.add(place(lettering('TIFFIN IN TIME', 0.36, 0.09, '#fff2d8'), s * 0.2425, 1.1, -0.93, (s * Math.PI) / 2)); return v;
}
/** Where hands, feet and everything else go: one set for the motorbikes, one for the scooters. In the vehicle's own space. */
const sit = (id) => { const { grip: [x, y, z], head: [hy, hz], rake: r } = BIKES[id], Y = hy + y * Math.cos(r) + z * Math.sin(r), Z = hz - y * Math.sin(r) + z * Math.cos(r); return { seat: seatOf(id), grips: { L: [x, Y, Z], R: [-x, Y, Z] } }; };
export const SADDLE = { bike: sit('saathi'), scooter: sit('gulab') };
export const COMMUTE = {}; COMMUTERS.forEach((P, i) => { const s = P.scooter; SEATS[P.id] = SADDLE[s ? 'scooter' : 'bike'].seat; SEATS[`${P.id} behind`] = s ? { hip: [0, 0.855, -0.68], pegs: [0.2, 0.33, -0.22] } : { hip: [0, 0.915, -0.66], pegs: [0.2, 0.39, -0.4] }; SPEC[P.id] = { ...SPEC.bike, name: P.name, commuter: true, accel: FAST.has(P.id) ? 8.4 : s ? 5.6 : 6.4, brake: 12, top: FAST.has(P.id) ? 21 : s ? 14 : P.id === 'sipahi' ? 19 : 17, steer: s ? 0.7 : 0.62, base: s ? 1.22 : 1.36, reverse: 1.8 }; COMMUTE[P.id] = (k) => makeCommuter(i, k); });
