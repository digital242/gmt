// Where the famous places stand: one plot each, cleared of the houses that would have been there. Each has a frame of its own,
// with its front looking along +z of that frame, towards its street or its water. Pure numbers.
import { bend, swing } from './bend.js';
import { LAMPS } from './thana-plan.js';
import { FIRE, HOSPITAL } from './civic-plan.js';
export const SITES = [
  { id: 'hotel', kind: 'hotel', name: 'The Samrat Palace Hotel', x: 2826, z: 334, yaw: Math.PI / 2, w: 58, d: 30 },
  { id: 'gate', kind: 'gate', name: 'Sagar Darwaza, the sea gate', x: 2896, z: 342, yaw: Math.PI / 2, w: 62, d: 62 },
  { id: 'station', kind: 'station', name: 'Kharghar Central station', x: 4002, z: -2547, yaw: -0.17, w: 88, d: 42 },
  { id: 'temple1', kind: 'temple', name: 'Shanti temple', x: -308, z: -8.1, yaw: 0, w: 40, d: 46 },
  { id: 'temple2', kind: 'temple', name: 'Surya temple', x: 3035.6, z: -1717, yaw: -0.925, w: 40, d: 46 },
  { id: 'temple3', kind: 'temple', name: 'The hill temple of Nadigaon', x: -365.7, z: -1838.6, yaw: 2.795, w: 36, d: 42 },
  { id: 'mosque1', kind: 'mosque', name: 'The Noor mosque', x: 309.2, z: -71.1, yaw: 2.993, w: 40, d: 46 },
  { id: 'mosque2', kind: 'mosque', name: 'The Jama mosque of Kharghar', x: 2775.5, z: -2096.2, yaw: -1.625, w: 40, d: 46 },
  { id: 'mosque3', kind: 'mosque', name: 'The mosque of Pipalgaon', x: 1302.5, z: -3386.2, yaw: 2.982, w: 36, d: 42 },
  { id: 'church1', kind: 'church', name: 'The church of the good shepherd', sign: 'GOOD SHEPHERD CHURCH', x: -305.9, z: 114.6, yaw: -Math.PI / 2, w: 34, d: 46 },
  { id: 'church2', kind: 'church', name: 'Hope church, Machhi Colony', sign: 'HOPE CHURCH', x: 2424.1, z: -3158.5, yaw: 1.322, w: 34, d: 46 },
  { id: 'church3', kind: 'church', name: 'Saint Mary by the lake', sign: 'SAINT MARY', x: 4065, z: -3254.5, yaw: 2.936, w: 34, d: 46 },
  { id: 'club1', kind: 'club', name: 'Club Neelam', x: 2640, z: 567.1, yaw: Math.PI, w: 30, d: 34, hue: 0x3a8aff },
  { id: 'club2', kind: 'club', name: 'Club Raat Rani', x: 3093.4, z: -2841.7, yaw: 2.806, w: 30, d: 34, hue: 0xff3a9a },
  { id: 'bar1', kind: 'bar', name: 'The Anchor bar', x: 2763.8, z: 343.8, yaw: -3.009, w: 18, d: 22, hue: 0x2f6a7a },
  { id: 'bar2', kind: 'bar', name: 'The Three Lamps bar', x: 3436.9, z: -1890, yaw: 2.877, w: 18, d: 22, hue: 0x8a4a22 },
  { id: 'bar3', kind: 'bar', name: 'The Samudra beach bar', x: 162.8, z: 310, yaw: 3.124, w: 18, d: 22, hue: 0xe08a2a, beach: true },
  { id: 'arms1', kind: 'arms', name: 'Gabbar Weapons Shop, Dheradhun', sign: 'GABBAR WEAPONS SHOP', x: -221.5, z: -80.5, yaw: 1.571, w: 14, d: 13, hue: 0x4a3a2a },
  { id: 'arms2', kind: 'arms', name: 'Gabbar Weapons Shop, Bada Bazaar', sign: 'GABBAR WEAPONS SHOP', x: 2719.9, z: -2027.9, yaw: 1.547, w: 15, d: 20, hue: 0x3a4a3a },
  { id: 'arms3', kind: 'arms', name: 'Gabbar Weapons Shop, downtown', sign: 'GABBAR WEAPONS SHOP', x: 2828.5, z: 33.7, yaw: -1.571, w: 20, d: 15.5, hue: 0x5a2a22 },
  { id: 'arms4', kind: 'arms', name: 'Gabbar Weapons Shop, Station Road', sign: 'GABBAR WEAPONS SHOP', x: 3801.9, z: -2469.2, yaw: -1.329, w: 15, d: 13.6, hue: 0x2f4256 },
  { id: 'works1', kind: 'works', name: 'The building site, Mill Road', x: 3038, z: -1124, yaw: -2.25, w: 31, d: 30 },
  { id: 'works2', kind: 'works', name: 'The building site, Bada Bazaar', x: 2771, z: -2217, yaw: -1.619, w: 33.8, d: 25.8 },
  { id: 'works3', kind: 'works', name: 'The building site, Station Road', x: 3865, z: -2401, yaw: 0.228, w: 33.4, d: 31.2 },
  { id: 'works4', kind: 'works', name: 'The building site, Highway Colony', x: 4208, z: -2887, yaw: -1.464, w: 25, d: 26 },
  { id: 'works5', kind: 'works', name: 'The building site, Naya Kharghar', x: 2688, z: -3621, yaw: -3.005, w: 35.5, d: 25.5 },
  { id: 'works6', kind: 'works', name: 'The building site, Race Course', x: 2614, z: -447, yaw: 1.59, w: 27.6, d: 30.3 },
  { id: 'thermodrain', kind: 'tower', name: 'Thermodrain', x: 3189, z: -2817, yaw: 3.01, w: 36, d: 25.5 },
].map((q) => ({ ...q, ...bend(q.x, q.z), yaw: q.yaw + (swing(q.x, q.z, 'x') + swing(q.x, q.z, 'z')) / 2 })).concat([
  // Found on the finished map, so nothing is bent any more.
  ['Dheradhun, sea side', 250.8, 165.2, 1.465], ['the forest road', 654.5, 85.7, -1.846], ['downtown', 2840.5, 72.2, 1.244], ['Mill Road', 3031.3, -928.3, 2.619], ['Bada Bazaar', 3009, -2271.5, 0.29], ['Highway Colony', 4157.7, -2721.5, 1.768],
].map(([n, x, z, yaw], i) => ({ id: `petrol${i + 1}`, kind: 'petrol', name: `Surya petrol pump, ${n}`, x, z, yaw, w: 30, d: 22 })), [['Dheradhun', 370, -36, 1.49], ['Purana Kharghar', 2900.4, -1334.8, 3.0391], ['Teen Batti', 3341.6, -2230.6, 1.5727]].map(([n, x, z, yaw], i) => ({ id: `thana${i + 1}`, kind: 'thana', name: `${n} police station`, x, z, yaw, w: 28.4, d: 27.6 })), [['firehall1', 'Dheradhun fire brigade', -654.5, -72.1, -0.048], ['firehall2', 'Kharghar fire brigade', 3396.5, -1585.3, -1.234], ['firehall3', 'Sagar Nagar fire brigade', 2568.9, -2184.7, -1.646]].map(([id, name, x, z, yaw]) => ({ id, kind: 'firehall', name, x, z, yaw, w: FIRE.w, d: FIRE.d })), [{ id: 'hospital1', kind: 'hospital', name: 'Kharghar general hospital', x: 4351.1, z: -2716.2, yaw: -3.496, w: HOSPITAL.w, d: HOSPITAL.d }, { id: 'airport', kind: 'terminal', name: 'Kharghar airport', x: 3400, z: -2584, yaw: Math.PI, w: 124, d: 42 }]).map((q) => ({ ...q, s: Math.sin(q.yaw), c: Math.cos(q.yaw) }));
/** The police stations. Each has a jail under it. */
export const THANAS = SITES.filter((q) => q.kind === 'thana');
/** The fire stations and the hospital one can walk through: civic-plan.js. */
export const HALLS = SITES.filter((q) => q.kind === 'firehall' || q.kind === 'hospital'), planOf = (q) => (q.kind === 'hospital' ? HOSPITAL : FIRE);
export const HOLY = SITES.filter((q) => ['temple', 'mosque', 'church'].includes(q.kind));
/** From the frame of a site to the world, and back. */
export const out = (q, x, z) => ({ x: q.x + x * q.c + z * q.s, z: q.z - x * q.s + z * q.c });
export const into = (q, x, z) => { const a = x - q.x, b = z - q.z; return { x: a * q.c - b * q.s, z: a * q.s + b * q.c }; };
/** The site under this point, if there is one. m: this much round about counts as well. */
export function siteAt(x, z, m = 0) { for (const q of SITES) { if (Math.abs(x - q.x) > 90 || Math.abs(z - q.z) > 90) continue; const p = into(q, x, z); if (Math.abs(p.x) < q.w / 2 + m && Math.abs(p.z) < q.d / 2 + m) return q; } return null; }

/** The sea road: the western shore of the lower city, from here to there. The houses on the water's side of it are gone. */
export const SEA_ROAD = { x0: 2330, x1: 2530, z0: 262, z1: 668 };

/** When the clubs and the bars are open. */
export const OPEN = { club: [20, 4], bar: [16, 2] };
/** Lamps inside and in front of these places, in their own frames: [x, y, z, how bright, only at night]. */
const LIT = {
  firehall: [...FIRE.lamps, [-1, 5.4, 16, 3, true], [-14, 3.4, 19, 2.4, true]].map(([x, y, z, k, night]) => [x, y + 0.14, z, k, night]), hospital: [...HOSPITAL.lamps, ...Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4) * 9.4, 2.9, -2 + Math.cos((i * Math.PI) / 4) * 9.4, 2.2, true]), [0, 3.3, 37, 3, true], [25, 3, -19, 2.6, true]].map(([x, y, z, k, night]) => [x, y + 0.14, z, k, night]),
  thana: LAMPS.map(([x, y, z, k, night]) => [x, y + 0.14, z, k, night]),
  terminal: [[-40, 9, 6, 4, false], [-14, 9, 6, 4, false], [14, 9, 6, 4, false], [40, 9, 6, 4, false], [-40, 9, -8, 4, false], [-14, 9, -8, 4, false], [14, 9, -8, 4, false], [40, 9, -8, 4, false], [-30, 6, 19, 3, true], [0, 6, 19, 3, true], [30, 6, 19, 3, true]],
  tower: [[-8, 6, 4, 3, false], [0, 6, 4, 3.4, false], [8, 6, 4, 3, false], [0, 3.4, -5, 2.4, false], [-9, 7.6, -6, 3, false], [0, 7.6, -6, 3, false], [8, 7.6, -6, 3, false], [0, 5, 11, 2.8, true]],
  temple: [[0, 4.4, 2, 2, false], [0, 3.4, -12, 2.6, false], [-9, 4.4, 18.5, 2.4, true], [9, 4.4, 18.5, 2.4, true]], mosque: [[0, 4.2, -14, 2.8, false], [-9, 4.2, -14, 2.4, false], [9, 4.2, -14, 2.4, false], [-8.5, 4.4, 17.4, 2.4, true], [8.5, 4.4, 17.4, 2.4, true]], church: [[0, 5, 2, 2.6, false], [0, 5, -7, 2.6, false], [0, 4, -16, 2.8, false], [-4.2, 4.4, 17.4, 2.2, true], [4.2, 4.4, 17.4, 2.2, true]],
  station: [[0, 8, -9, 3.6, false], [0, 8, 0, 3.6, false], [0, 8, 6, 3, false], [-20, 4.4, -18, 2.4, true], [20, 4.4, -18, 2.4, true], [-18, 5, 14.4, 2.6, true], [18, 5, 14.4, 2.6, true]], hotel: [[-4, 4.4, 13, 2.6, true], [4, 4.4, 13, 2.6, true], [-16, 4.4, 13, 2.4, true], [16, 4.4, 13, 2.4, true], [0, 4, 8, 2.6, true]], gate: [[-24, 5, -26, 2.6, true], [24, 5, -26, 2.6, true], [-24, 5, 2, 2.6, true], [24, 5, 2, 2.6, true], [0, 6, 14, 3, true], [-24, 5, 26, 2.4, true], [24, 5, 26, 2.4, true]],
  club: [[11, 3.6, -7, 3, false], [11, 3.6, 1, 3, false], [-10, 3.2, 3, 2.6, false], [-10, 3.2, -7, 2.6, false], [0, 4.6, -4, 3.4, false], [0, 4, 8, 3, false], [0, 4, 16, 2.6, true]], arms: [[-3.4, 3.2, -2, 2.6, false], [3.4, 3.2, -2, 2.6, false], [0, 3.2, 2.6, 2.4, false], [0, 3.6, 7.4, 2, true]], bar: [[-4, 3, -4, 2.2, false], [4, 3, -4, 2.2, false], [0, 3, 3, 2.2, false], [0, 3.6, 10, 2, true]],
};
export const PLACE_LAMPS = SITES.flatMap((q) => (LIT[q.kind] ?? []).map(([x, y, z, k, night]) => { const p = out(q, x, z); return [p.x, y, p.z, k, night, q]; }));
