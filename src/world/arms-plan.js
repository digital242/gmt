// What the weapon shops sell: five things to swing and fifteen that shoot, all of them invented for this country, and all of them in
// the same catalogue in every shop. Pure data.
import { SITES, into, out } from './sites.js';
/**
 * type: melee, pistol, smg, shotgun, rifle, sniper, bow, launcher. dmg: one hit (a man in the street stands about 45). gap: seconds between
 * shots. auto: goes on while the trigger is held. mag: how many it holds, box: how many come with it and in every new box. load: seconds
 * to fill it. range: metres. wide: how far off a shot can go from the hip, in radians. long: held in both arms. sound: which recording.
 */
export const ARMS = [
  { id: 'knuckles', type: 'melee', name: 'Brass knuckles', price: 120, what: 'For people who talk with their hands' },
  { id: 'bat', type: 'melee', name: 'Cricket bat', price: 180, what: 'Straight drive, both ways' },
  { id: 'kukri', type: 'melee', name: 'Kukri', price: 350, what: 'He hits with the back of it' },
  { id: 'machete', type: 'melee', name: 'Jungle machete', price: 450, what: 'The flat side hurts enough' },
  { id: 'hammer', type: 'melee', name: 'Sledgehammer', price: 600, what: 'Slow. Final' },
  { id: 'chidiya', type: 'pistol', name: 'Chidiya', price: 500, what: 'Small pistol, seven shots', dmg: 16, gap: 0.24, mag: 7, box: 42, load: 1.1, range: 45, wide: 0.03, sound: ['shotA', 1.25, 0.5] },
  { id: 'sarkar', type: 'pistol', name: 'Sarkar', price: 800, what: 'Service pistol, twelve shots', dmg: 20, gap: 0.22, mag: 12, box: 60, load: 1.2, range: 55, wide: 0.026, sound: ['shotA', 1.05, 0.6] },
  { id: 'begum', type: 'pistol', name: 'Begum', price: 1200, what: 'Six-shot revolver, ivory grip', dmg: 34, gap: 0.45, mag: 6, box: 36, load: 1.9, range: 60, wide: 0.022, drum: true, sound: ['shotB', 0.85, 0.75] },
  { id: 'dhanush', type: 'bow', name: 'Dhanush', price: 900, what: 'A bow. Nobody hears it', dmg: 40, gap: 0.9, mag: 1, box: 24, load: 0.75, range: 60, wide: 0.012, long: true, quiet: true },
  { id: 'donali', type: 'shotgun', name: 'Do-nali', price: 1500, what: 'Double barrel, two answers', dmg: 11, pellets: 8, gap: 0.35, mag: 2, box: 30, load: 1.7, range: 26, wide: 0.075, long: true, sound: ['boom', 1.15, 0.7] },
  { id: 'nagraj', type: 'pistol', name: 'Nagraj', price: 2000, what: 'Heavy pistol with a bite', dmg: 42, gap: 0.42, mag: 7, box: 42, load: 1.4, range: 65, wide: 0.026, sound: ['shotB', 0.7, 0.85] },
  { id: 'machhar', type: 'smg', name: 'Machhar', price: 2400, what: 'Buzzes. Thirty shots', dmg: 11, gap: 0.085, auto: true, mag: 30, box: 180, load: 1.6, range: 40, wide: 0.05, sound: ['rattle', 1.3, 0.4] },
  { id: 'shikari', type: 'rifle', name: 'Shikari', price: 2800, what: 'Hunting rifle, wooden stock', dmg: 58, gap: 0.95, mag: 5, box: 40, load: 2.1, range: 140, wide: 0.014, long: true, scope: 0.5, sound: ['boom', 1.35, 0.6] },
  { id: 'dhamaka', type: 'shotgun', name: 'Dhamaka', price: 3400, what: 'Pump gun, six shells', dmg: 12, pellets: 8, gap: 0.75, mag: 6, box: 48, load: 2.4, range: 30, wide: 0.065, long: true, sound: ['boom', 1, 0.8] },
  { id: 'bhramar', type: 'smg', name: 'Bhramar', price: 4200, what: 'Heavier buzz, better manners', dmg: 14, gap: 0.075, auto: true, mag: 40, box: 240, load: 1.7, range: 50, wide: 0.04, sound: ['rattle', 1.15, 0.45] },
  { id: 'vayu', type: 'rifle', name: 'Vayu', price: 5600, what: 'Automatic rifle, light', dmg: 20, gap: 0.1, auto: true, mag: 30, box: 210, load: 2, range: 110, wide: 0.032, long: true, sound: ['rattle', 1, 0.6] },
  { id: 'garud', type: 'rifle', name: 'Garud', price: 7800, what: 'Automatic rifle, serious', dmg: 27, gap: 0.12, auto: true, mag: 30, box: 210, load: 2.1, range: 120, wide: 0.03, long: true, sound: ['rattle', 0.85, 0.7] },
  { id: 'chakor', type: 'sniper', name: 'Chakor', price: 9500, what: 'Long rifle with a glass eye', dmg: 120, gap: 1.4, mag: 5, box: 30, load: 2.6, range: 320, wide: 0.02, long: true, scope: 1, sound: ['boom', 0.85, 0.9] },
  { id: 'gadgad', type: 'rifle', name: 'Gadgad', price: 12500, what: 'Belt gun. A hundred at a time', dmg: 24, gap: 0.085, auto: true, mag: 100, box: 400, load: 3.6, range: 110, wide: 0.045, long: true, heavy: true, sound: ['rattle', 0.78, 0.75] },
  { id: 'diwali', type: 'launcher', name: 'Diwali', price: 15000, what: 'Throws one very large firework', dmg: 90, gap: 1.2, mag: 1, box: 8, load: 2.4, range: 90, wide: 0.01, long: true, heavy: true, blast: 4.6, sound: ['boom', 0.7, 0.9] },
];
/** What no shop has: the soldiers of the base carry them, and the rest lies in their bunker. g: how fast it falls, speed: how fast it goes, fuse: seconds until it goes off by itself. */
export const SPECIALS = [
  { id: 'saaya', type: 'smg', name: 'Saaya', price: 0, army: true, what: 'Says nothing. Nobody hears it', dmg: 19, gap: 0.07, auto: true, mag: 35, box: 210, load: 1.6, range: 60, wide: 0.03, long: true, quiet: true, hush: true, sound: ['shotA', 1.7, 0.16] },
  { id: 'prahari', type: 'rifle', name: 'Prahari', price: 0, army: true, what: 'What the army carries', dmg: 32, gap: 0.095, auto: true, mag: 40, box: 240, load: 1.9, range: 150, wide: 0.022, long: true, sound: ['rattle', 0.95, 0.72] },
  { id: 'chakri', type: 'rifle', name: 'Chakri', price: 0, army: true, what: 'Six barrels, going round', dmg: 22, gap: 0.04, auto: true, spin: 0.45, mag: 300, box: 900, load: 4.2, range: 120, wide: 0.05, long: true, heavy: true, sound: ['rattle', 1.45, 0.62] },
  { id: 'gaaj', type: 'sniper', name: 'Gaaj', price: 0, army: true, what: 'Lightning, through a rail', dmg: 320, gap: 1.7, mag: 4, box: 24, load: 2.8, range: 400, wide: 0.004, long: true, scope: 1, beam: 0x6ae0ff, sound: ['boom', 1.9, 0.75] },
  { id: 'bauchhaar', type: 'launcher', name: 'Bauchhaar', price: 0, army: true, what: 'Six small bombs, one after another', dmg: 95, gap: 0.42, mag: 6, box: 24, load: 3.4, range: 90, wide: 0.012, long: true, blast: 4.2, speed: 38, g: 12, fire: true, sound: ['boom', 1.7, 0.5] },
  { id: 'agneya', type: 'launcher', name: 'Agneya', price: 0, army: true, what: 'For whatever has wheels, tracks or wings', dmg: 170, gap: 1.4, mag: 1, box: 8, load: 2.9, range: 220, wide: 0.004, long: true, heavy: true, blast: 6.4, speed: 78, g: 1, fire: true, smoke: true, sound: ['boom', 0.8, 1] },
  { id: 'gola', type: 'launcher', name: 'Gola', price: 0, army: true, what: 'Count to two. Then do not be there', dmg: 120, gap: 0.95, mag: 1, box: 12, load: 0.5, range: 40, wide: 0.01, thrown: true, quiet: true, blast: 5.2, speed: 16, g: 13, fuse: 2.1, fire: true, sound: ['shotA', 0.6, 0.05] },
];
export const ALL = [...ARMS, ...SPECIALS];
export const armOf = (id) => ALL.find((a) => a.id === id) ?? null, boxPrice = (a) => Math.max(20, Math.round((a.price * 0.06) / 10) * 10);
export const SHOPS = SITES.filter((q) => q.kind === 'arms').map((q) => ({ id: q.id, name: q.name, q, owner: { ...out(q, 0, -4.35), yaw: q.yaw }, counter: out(q, 0, -1.9), door: out(q, 0, 5.4), street: out(q, 0, 8.2) }));
/** Inside which shop somebody stands, or null. */
export const shopAt = (p) => (p.y > 14 || p.y < -4 ? null : SHOPS.find((s) => { if (Math.abs(p.x - s.q.x) > 12 || Math.abs(p.z - s.q.z) > 12) return false; const a = into(s.q, p.x, p.z); return Math.abs(a.x) < 6.2 && a.z > -5.6 && a.z < 5.4; }) ?? null);
/** Which piece on the wall somebody means: near enough to reach, and nearest to the middle of what they are looking at. at: where they stand. eye, look: the camera. */
export function meant(s, at, eye, look) { const p = into(s.q, at.x, at.z), y0 = at.y; if (Math.abs(p.x) < 2.7) return null; let best = null, far = 9; for (const h of HOOKS) { if (h.s !== Math.sign(p.x) || Math.abs(h.z - p.z) > 1.7) continue; const w = out(s.q, h.x, h.z), dx = w.x - eye.x, dy = y0 + h.y - eye.y, dz = w.z - eye.z, l = Math.hypot(dx, dy, dz) || 1, a = 1 - (dx * look.x + dy * look.y + dz * look.z) / l, d = a * 3 + Math.abs(h.z - p.z) * 0.12; if (d < far) { far = d; best = h; } } return best; }
/** Where each piece hangs on the walls: five over five on either side, in the frame of the shop. */
export const HOOKS = ARMS.map((a, i) => { const s = i < 10 ? -1 : 1, k = i % 10; return { id: a.id, x: s * 5.92, y: k < 5 ? 2.72 : 1.76, z: -1.6 + (k % 5) * 1.5, s }; });
