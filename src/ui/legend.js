// What the pictures on the map mean: every kind of place worth finding, the little picture that stands for it, and where each
// one is. Only what is really built is listed, so a picture never leads to an empty plot.
import { CIVIC, PEAK, TRACK, VILLAGES } from '../world/atlas.js';
import { HAVELI } from '../world/estate-plan.js';
import { GYM } from '../world/gym-plan.js';
import { ROOMS } from '../world/showroom-plan.js';
import { LIBAAS } from '../world/libaas-plan.js';
import { SITES } from '../world/sites.js';
import { METRO, RAIL } from '../world/rail.js';
import { yards } from '../world/farm-plan.js';
import { BUNGEE, CAMP, LAUNCH, ZIP_A } from '../world/adventure-plan.js';

const place = (k) => SITES.filter((q) => q.kind === k), civic = (k) => CIVIC.filter((q) => q.kind === k), room = (...ids) => ids.map((i) => ROOMS[i]).map((r) => ({ name: r.name, x: (r.x0 + r.x1) / 2, z: r.front }));
/** kind, what it is called, its colour, its picture on a field 24 across, and where they are. */
export const LEGEND = [
  ['police', 'Police station', '#2b5fd0', 'M12 3 L20 6 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V6 Z M12 8 L13.2 10.9 L16.3 11.1 L13.9 13.1 L14.7 16.1 L12 14.4 L9.3 16.1 L10.1 13.1 L7.7 11.1 L10.8 10.9 Z', civic('police')],
  ['army', 'Military base', '#5c7030', 'M12 2.5 L14.7 9 L21.6 9.5 L16.3 14 L18 20.8 L12 17.1 L6 20.8 L7.7 14 L2.4 9.5 L9.3 9 Z', [{ name: 'The military base', x: 4925, z: -1000 }]],
  ['hospital', 'Hospital', '#1f8a55', 'M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z', civic('hospital')],
  ['fire', 'Fire brigade', '#d2321f', 'M12 2 C13 6 18 8 18 14 C18 18 15.5 21.5 12 21.5 C8.5 21.5 6 18 6 14 C6 11.5 7.5 10 8.5 8.5 C9 10 9.8 10.7 10.6 11 C10.4 8 10.6 5 12 2 Z', civic('fire')],
  ['temple', 'Temple', '#e07818', 'M12 1.5 L13.2 4 L16.6 11 H18 V13.5 H20 V21.5 H14 V17 C14 15.6 13 14.8 12 14.8 C11 14.8 10 15.6 10 17 V21.5 H4 V13.5 H6 V11 H7.4 L10.8 4 Z', place('temple')],
  ['mosque', 'Mosque', '#1f8a6a', 'M12 3 C12.8 5 17.5 7 17.5 11.5 H20 V21.5 H14.4 V18 C14.4 16.4 13.2 15.4 12 15.4 C10.8 15.4 9.6 16.4 9.6 18 V21.5 H4 V11.5 H6.5 C6.5 7 11.2 5 12 3 Z M2 6 L3 4 L4 6 V10 H2 Z M20 6 L21 4 L22 6 V10 H20 Z', place('mosque')],
  ['church', 'Church', '#5a6ac0', 'M11 1.5 H13 V3.8 H15.2 V5.8 H13 V8 L18 12 V14 L21.5 16 V21.5 H14 V18 C14 16.6 13 16 12 16 C11 16 10 16.6 10 18 V21.5 H2.5 V16 L6 14 V12 L11 8 V5.8 H8.8 V3.8 H11 Z', place('church')],
  ['sights', 'Famous places', '#c8982a', 'M3 4 H21 V7 H19.5 V21.5 H15.5 V13.5 C15.5 11.4 14 10 12 10 C10 10 8.5 11.4 8.5 13.5 V21.5 H4.5 V7 H3 Z', [...place('gate'), ...place('hotel'), { name: 'The sea road', x: 2462, z: 470 }]],
  ['station', 'Railway station', '#3a4a5a', 'M7 2.5 H17 C18.7 2.5 20 3.8 20 5.5 V15 C20 16.7 18.7 18 17 18 L19 21 H16.8 L15.6 19 H8.4 L7.2 21 H5 L7 18 C5.3 18 4 16.7 4 15 V5.5 C4 3.8 5.3 2.5 7 2.5 Z M6.5 6 V11 H17.5 V6 Z M7 13.4 H9.6 V15.6 H7 Z M14.4 13.4 H17 V15.6 H14.4 Z', RAIL.stops.map((q) => ({ name: `${q.name} railway station`, x: q.x, z: q.z }))],
  ['metro', 'Metro station', '#12757c', 'M3.5 20 V4 H7.6 L12 11.6 L16.4 4 H20.5 V20 H16.8 V10.4 L12.9 17 H11.1 L7.2 10.4 V20 Z', METRO.stops.map((q) => ({ name: `${q.name} metro station`, x: q.x, z: q.z }))],
  ['farm', 'Farms and horses', '#7a8a1e', 'M11 21 V13 C7.5 13 5.5 11 5.2 7.6 C8.6 7.6 10.6 9 11.4 11.4 C11 7.4 11.6 4.6 13.4 2 C15.6 5 16 8 14.4 11.2 C15.6 9.6 17.2 8.8 19.4 8.8 C19.2 12 17 14 13.4 14 V21 Z', yards.map((f, i) => ({ name: `Morgaon farm ${i + 1}`, x: f.x, z: f.z + 26 }))],
  ['tower', 'Thermodrain', '#e73d25', 'M12 3 A9 9 0 1 0 12.01 3 Z M12 7 A5 5 0 1 1 11.99 7 Z', place('tower')],
  ['club', 'Clubs and bars', '#c02a8a', 'M3 3.5 H21 L13.4 12.5 V18.6 H17 V21 H7 V18.6 H10.6 V12.5 Z M7.6 6 L9.3 8 H14.7 L16.4 6 Z', [...place('club'), ...place('bar')]],
  ['school', 'School', '#b08a2a', 'M12 3 L23 8.5 L12 14 L1 8.5 Z M5.5 12.2 L12 15.6 L18.5 12.2 V17 C16.5 19 14.4 20 12 20 C9.6 20 7.5 19 5.5 17 Z', civic('school')],
  ['waste', 'Garbage department', '#5a8a3a', 'M9 3 H15 V5 H20 V7.5 H4 V5 H9 Z M5.5 9 H18.5 L17.3 21.5 H6.7 Z', civic('waste')],
  ['petrol', 'Petrol pumps', '#c81e14', 'M4 3 H13 V11 H14.6 C16 11 16.6 12 16.6 13.2 V17 C16.6 18.6 18.6 18.6 18.6 17 V9.6 L16.4 7.2 L17.6 6 L20.4 8.8 V17 C20.4 21 14.8 21 14.8 17 V13 H13 V21 H4 Z M6 5 V9.6 H11 V5 Z', place('petrol')],
  ['circuit', 'The circuit', '#1a1c20', 'M4 2.5 H6 V21.5 H4 Z M7 3 H10.5 V6.5 H14 V3 H17.5 V6.5 H21 V10 H17.5 V13.5 H14 V10 H10.5 V13.5 H7 V10 H10.5 V6.5 H7 Z', [{ name: 'The Kharghar Circuit', x: 3590, z: -150 }]],
  ['airport', 'Airport and airfield', '#7a56c8', 'M12 2 C13.2 2 13.6 3.6 13.6 5 V9 L22 14 V16 L13.6 13.6 V18 L16.4 20.2 V21.8 L12 20.6 L7.6 21.8 V20.2 L10.4 18 V13.6 L2 16 V14 L10.4 9 V5 C10.4 3.6 10.8 2 12 2 Z', [{ name: 'The airport', x: 3400, z: -2606 }, { name: 'The airfield', x: 2650, z: -2560 }]],
  ['port', 'Port', '#2f7f96', 'M12 2.5 A2.6 2.6 0 0 1 13.3 7.3 V9 H17 V11.4 H13.3 V18.6 C16 18.2 18 16.6 18.6 14.4 L16.6 15 L19.6 11 L22 15.4 L20.6 14.9 C19.8 18.8 16.4 21.6 12 21.6 C7.6 21.6 4.2 18.8 3.4 14.9 L2 15.4 L4.4 11 L7.4 15 L5.4 14.4 C6 16.6 8 18.2 10.7 18.6 V11.4 H7 V9 H10.7 V7.3 A2.6 2.6 0 0 1 12 2.5 Z', [{ name: 'The port', x: 3700, z: -640 }]],
  ['beach', 'Beach', '#d09a2a', 'M12 3 C17.5 3 21.5 7 21.5 12 C19.6 10.4 17.4 10.4 15.8 12 C14.8 10.8 13.9 10.4 13.1 10.3 V19 H20 V21.5 H4 V19 H10.9 V10.3 C10.1 10.4 9.2 10.8 8.2 12 C6.6 10.4 4.4 10.4 2.5 12 C2.5 7 6.5 3 12 3 Z', [{ name: 'Samudra beach', x: 0, z: 300 }]],
  ['peak', 'Mountain', '#7d7466', 'M9 5 L13 12 L15.5 8 L22.5 20.5 H1.5 Z', [{ name: PEAK.name, x: PEAK.x, z: PEAK.z }]],
  ['village', 'Village', '#a0642c', 'M12 3 L22 11.5 H19 V21 H14 V14.5 H10 V21 H5 V11.5 H2 Z', VILLAGES],
  ['adventure', 'The mountain sports', '#e85a1e', 'M12 2 L15 9 L22 9 L16.5 13.5 L18.5 21 L12 16.5 L5.5 21 L7.5 13.5 L2 9 L9 9 Z', [{ name: 'The Baagh Riders’ camp', x: CAMP.x, z: CAMP.z }, { name: 'Paragliding, Baagh Pahad', x: LAUNCH.x, z: LAUNCH.z }, { name: 'The zipline', x: ZIP_A.x, z: ZIP_A.z }, { name: 'Bungee, the port', x: BUNGEE.x, z: BUNGEE.z }]],
  ['track', 'Off-road track', '#b4561c', 'M4 2.5 H6.4 V21.5 H4 Z M7.4 4 H11 V7.6 H14.6 V4 H18.2 V7.6 H21 V11.2 H18.2 V14.8 H14.6 V11.2 H11 V14.8 H7.4 V11.2 H11 V7.6 H7.4 Z', [{ name: 'The dirt track', x: TRACK.lap[0].x, z: TRACK.lap[0].z }]],
  ['motors', 'Cars and bikes for sale', '#b03a6a', 'M6.4 6 H17.6 L20 11 L22 12.4 V18 H19.8 V20.4 H16.8 V18 H7.2 V20.4 H4.2 V18 H2 V12.4 L4 11 Z M7.8 8.2 L6.6 11 H17.4 L16.2 8.2 Z', room('motors', 'cycles')],
  ['shop', 'Clothes and helmets', '#8a4ac0', 'M8.5 3 L12 5.6 L15.5 3 L22 7 L19.6 11.4 L17.4 10.2 V21 H6.6 V10.2 L4.4 11.4 L2 7 Z', [...room('wear', 'helmets'), { name: 'Libaas, clothes and suits', x: LIBAAS.x0, z: LIBAAS.lot.cz }]],
  ['arms', 'Weapon shops', '#4a4038', 'M2 7 H21 V11 H13.5 L12.6 13.4 H9.8 L8.6 20 H4 L5.6 12.4 L2 11 Z', place('arms')],
  ['gym', 'Gym', '#4a6a8a', 'M2 9.5 H4 V7 H7 V10.7 H17 V7 H20 V9.5 H22 V14.5 H20 V17 H17 V13.3 H7 V17 H4 V14.5 H2 Z', [{ name: 'Surya Gym', x: (GYM.room.x0 + GYM.room.x1) / 2, z: (GYM.room.z0 + GYM.room.z1) / 2 }]],
  ['basti', 'Lal Basti', '#b8453a', 'M4 21 V10 L12 3 L20 10 V21 H15 V15 H9 V21 Z M2 21 H22 V23 H2 Z', [{ name: 'Lal Basti, Kamla bai’s chai stall', x: 3030, z: -1580 }]],
  ['home', 'Home and garage', '#e08a1e', 'M12 3 L22 11.5 H19 V21 H5 V11.5 H2 Z M12 12 A2.6 2.6 0 1 0 12.01 12 Z', [{ name: 'The haveli', x: (HAVELI.x0 + HAVELI.x1) / 2, z: (HAVELI.z0 + HAVELI.z1) / 2 }, { name: 'Rahim & Son', x: 26, z: 45 }]],
].map(([kind, name, hex, d, spots]) => ({ kind, name, hex, d, spots: spots.map((q) => ({ name: q.name, x: q.x, z: q.z, kind })) }));

const art = new Map(); const shape = (L) => { if (!art.has(L.kind)) art.set(L.kind, new Path2D(L.d)); return art.get(L.kind); };
/** One of the pictures, in the middle of X, Y and r pixels from its middle to its side. */
export function badge(x, L, X, Y, r) { x.save(); x.translate(X, Y); x.beginPath(); x.roundRect(-r, -r, r * 2, r * 2, r * 0.42); x.fillStyle = L.hex; x.fill(); x.lineWidth = Math.max(1, r * 0.16); x.strokeStyle = '#fff'; x.stroke(); const k = (r * 1.42) / 24; x.scale(k, k); x.translate(-12, -12); x.fillStyle = '#fff'; x.fill(shape(L), 'evenodd'); x.restore(); }
/** The panel beside the map. pick: called with the nearest place of the kind that was pressed. */
export function panel(box, pick) {
  const list = box.querySelector('div'); for (const L of LEGEND) { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), n = document.createElement('small'); b.type = 'button'; b.dataset.kind = L.kind; c.width = c.height = 56; badge(c.getContext('2d'), L, 28, 28, 25); t.textContent = L.name; n.textContent = L.spots.length > 1 ? L.spots.length : ''; b.append(c, t, n); b.onclick = () => pick(L); list.append(b); }
}
