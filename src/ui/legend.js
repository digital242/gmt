// What the pictures on the map mean: every kind of place worth finding, the little picture that stands for it, and where each
// one is. Only what is really built is listed, so a picture never leads to an empty plot.
import { CIVIC, PEAK, TRACK, VILLAGES } from '../world/atlas.js';
import { HAVELI } from '../world/estate-plan.js';
import { GYM } from '../world/gym-plan.js';
import { ROOMS } from '../world/showroom-plan.js';

const civic = (k) => CIVIC.filter((q) => q.kind === k), room = (...ids) => ids.map((i) => ROOMS[i]).map((r) => ({ name: r.name, x: (r.x0 + r.x1) / 2, z: r.front }));
/** kind, what it is called, its colour, its picture on a field 24 across, and where they are. */
export const LEGEND = [
  ['police', 'Police station', '#2b5fd0', 'M12 3 L20 6 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V6 Z M12 8 L13.2 10.9 L16.3 11.1 L13.9 13.1 L14.7 16.1 L12 14.4 L9.3 16.1 L10.1 13.1 L7.7 11.1 L10.8 10.9 Z', civic('police')],
  ['army', 'Military base', '#5c7030', 'M12 2.5 L14.7 9 L21.6 9.5 L16.3 14 L18 20.8 L12 17.1 L6 20.8 L7.7 14 L2.4 9.5 L9.3 9 Z', [{ name: 'The military base', x: 4925, z: -1000 }]],
  ['hospital', 'Hospital', '#1f8a55', 'M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z', civic('hospital')],
  ['fire', 'Fire brigade', '#d2321f', 'M12 2 C13 6 18 8 18 14 C18 18 15.5 21.5 12 21.5 C8.5 21.5 6 18 6 14 C6 11.5 7.5 10 8.5 8.5 C9 10 9.8 10.7 10.6 11 C10.4 8 10.6 5 12 2 Z', civic('fire')],
  ['waste', 'Garbage department', '#5a8a3a', 'M9 3 H15 V5 H20 V7.5 H4 V5 H9 Z M5.5 9 H18.5 L17.3 21.5 H6.7 Z', civic('waste')],
  ['airport', 'Airport and airfield', '#7a56c8', 'M12 2 C13.2 2 13.6 3.6 13.6 5 V9 L22 14 V16 L13.6 13.6 V18 L16.4 20.2 V21.8 L12 20.6 L7.6 21.8 V20.2 L10.4 18 V13.6 L2 16 V14 L10.4 9 V5 C10.4 3.6 10.8 2 12 2 Z', [{ name: 'The airport', x: 3400, z: -2606 }, { name: 'The airfield', x: 2650, z: -2560 }]],
  ['port', 'Port', '#2f7f96', 'M12 2.5 A2.6 2.6 0 0 1 13.3 7.3 V9 H17 V11.4 H13.3 V18.6 C16 18.2 18 16.6 18.6 14.4 L16.6 15 L19.6 11 L22 15.4 L20.6 14.9 C19.8 18.8 16.4 21.6 12 21.6 C7.6 21.6 4.2 18.8 3.4 14.9 L2 15.4 L4.4 11 L7.4 15 L5.4 14.4 C6 16.6 8 18.2 10.7 18.6 V11.4 H7 V9 H10.7 V7.3 A2.6 2.6 0 0 1 12 2.5 Z', [{ name: 'The port', x: 3700, z: -640 }]],
  ['beach', 'Beach', '#d09a2a', 'M12 3 C17.5 3 21.5 7 21.5 12 C19.6 10.4 17.4 10.4 15.8 12 C14.8 10.8 13.9 10.4 13.1 10.3 V19 H20 V21.5 H4 V19 H10.9 V10.3 C10.1 10.4 9.2 10.8 8.2 12 C6.6 10.4 4.4 10.4 2.5 12 C2.5 7 6.5 3 12 3 Z', [{ name: 'Samudra beach', x: 0, z: 300 }]],
  ['peak', 'Mountain', '#7d7466', 'M9 5 L13 12 L15.5 8 L22.5 20.5 H1.5 Z', [{ name: PEAK.name, x: PEAK.x, z: PEAK.z }]],
  ['village', 'Village', '#a0642c', 'M12 3 L22 11.5 H19 V21 H14 V14.5 H10 V21 H5 V11.5 H2 Z', VILLAGES],
  ['track', 'Off-road track', '#b4561c', 'M4 2.5 H6.4 V21.5 H4 Z M7.4 4 H11 V7.6 H14.6 V4 H18.2 V7.6 H21 V11.2 H18.2 V14.8 H14.6 V11.2 H11 V14.8 H7.4 V11.2 H11 V7.6 H7.4 Z', [{ name: 'The dirt track', x: TRACK.lap[0].x, z: TRACK.lap[0].z }]],
  ['motors', 'Cars and bikes for sale', '#b03a6a', 'M6.4 6 H17.6 L20 11 L22 12.4 V18 H19.8 V20.4 H16.8 V18 H7.2 V20.4 H4.2 V18 H2 V12.4 L4 11 Z M7.8 8.2 L6.6 11 H17.4 L16.2 8.2 Z', room('motors', 'cycles')],
  ['shop', 'Clothes and helmets', '#8a4ac0', 'M8.5 3 L12 5.6 L15.5 3 L22 7 L19.6 11.4 L17.4 10.2 V21 H6.6 V10.2 L4.4 11.4 L2 7 Z', room('wear', 'helmets')],
  ['gym', 'Gym', '#4a6a8a', 'M2 9.5 H4 V7 H7 V10.7 H17 V7 H20 V9.5 H22 V14.5 H20 V17 H17 V13.3 H7 V17 H4 V14.5 H2 Z', [{ name: 'Surya Gym', x: (GYM.room.x0 + GYM.room.x1) / 2, z: (GYM.room.z0 + GYM.room.z1) / 2 }]],
  ['home', 'Your home and your garage', '#e08a1e', 'M12 3 L22 11.5 H19 V21 H5 V11.5 H2 Z M12 12 A2.6 2.6 0 1 0 12.01 12 Z', [{ name: 'The haveli', x: (HAVELI.x0 + HAVELI.x1) / 2, z: (HAVELI.z0 + HAVELI.z1) / 2 }, { name: 'Iqbal & Son', x: 26, z: 45 }]],
].map(([kind, name, hex, d, spots]) => ({ kind, name, hex, d, spots: spots.map((q) => ({ name: q.name, x: q.x, z: q.z, kind })) }));

const art = new Map(); const shape = (L) => { if (!art.has(L.kind)) art.set(L.kind, new Path2D(L.d)); return art.get(L.kind); };
/** One of the pictures, in the middle of X, Y and r pixels from its middle to its side. */
export function badge(x, L, X, Y, r) { x.save(); x.translate(X, Y); x.beginPath(); x.roundRect(-r, -r, r * 2, r * 2, r * 0.42); x.fillStyle = L.hex; x.fill(); x.lineWidth = Math.max(1, r * 0.16); x.strokeStyle = '#fff'; x.stroke(); const k = (r * 1.42) / 24; x.scale(k, k); x.translate(-12, -12); x.fillStyle = '#fff'; x.fill(shape(L), 'evenodd'); x.restore(); }
/** The panel beside the map. pick: called with the nearest place of the kind that was pressed. */
export function panel(box, pick) {
  const list = box.querySelector('div'); for (const L of LEGEND) { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'), n = document.createElement('small'); b.type = 'button'; b.dataset.kind = L.kind; c.width = c.height = 56; badge(c.getContext('2d'), L, 28, 28, 25); t.textContent = L.name; n.textContent = L.spots.length > 1 ? L.spots.length : ''; b.append(c, t, n); b.onclick = () => pick(L); list.append(b); }
}
