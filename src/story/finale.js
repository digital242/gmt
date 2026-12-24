// The end of the story, and the beginning of the empire: one flight of the camera, from the table on the roof to the corner
// where he was left, while ten years go over the roofs. What he earned runs along with it. Pure logic: no rendering, no DOM.
import { clamp, lerp, smooth } from '../core/math.js';
import { LIFT } from '../world/metro-plan.js';
import { along, BIN } from './childhood.js';
import { rupees } from './works.js';

export const TABLE = { x: 880, z: -8, y: LIFT.top }, HOUSE = { x: 6, z: 60.4, lamp: { x: BIN.x, z: BIN.z } }, END = { x: 3.9, z: 57.2, yaw: -Math.PI / 2 };
/** When he goes out over the edge, when he comes down on the old corner, and when it is time for the title. */
const OUT = 22, DOWN = 112, TITLE = 133, LEN = 158, WORTH = 1084000000, S = 0, N = Math.PI, W = -Math.PI / 2, E = Math.PI / 2;
const ROOF = { kesari: [878.7, -9.5, S], hero: [880, -9.6, S], asha: [881.3, -9.5, S], iqbal: [878.2, -6.5, N], tara: [879.6, -6.4, N], nargis: [881.2, -6.5, N], kabir_man: [882.9, -7.9, W] }, CORNER = { hero: [END.x, END.z, W], munni: [2.3, 56.9, E], kabir: [1.5, 59.6, 1.9], iqbal: [4.7, 58.8, -1.3], asha: [4.9, 60.2, -1.5], kesari: [5.1, 55.9, -1.2], tara: [4.1, 61.4, -2.2] }, ROW = [872.6, 875.4, 884.6, 887.4];
const PATH = [[0, 881.4, 2.4, -1.2, 880, 1.35, -9], [8, 879.6, 2.2, -2.6, 880.1, 1.4, -9.2], [15, 877.4, 2.1, -4.2, 879.9, 1.45, -9.4], [20, 876, 2.5, -4.6, 879.8, 1.5, -9.3], [25, 872, 8, 4.5, 876, 1, -6], [29, 868, 4, 22, 879, -6, 1], [35, 878, -40, 44, 880, -34, 1]].map(([t, x, y, z, a, b, c]) => [t, x, LIFT.top + y, z, a, LIFT.top + b, c]).concat([[41, 888, 6.4, 47, 880, 3.6, 24], [50, 866, 4.6, 46, 864, 2.4, 24], [57, 842, 8.4, 44, 814, 9, 26], [64, 804, 10, 43, 764, 6, 40], [72, 736, 10, 40.6, 700, 5, 41], [79, 664, 13, 40, 620, 9, 44], [84, 560, 24, 44, 500, 13, 44], [91, 330, 25, 40, 270, 13, 36], [97, 176, 27, 38, 110, 9, 42], [102, 66, 20, 47, 28, 3, 44], [106, 39.5, 13.4, 45, 24, 2, 44.2], [109.5, 14, 18.5, 60, 2, 4, 62], [113.5, -1.6, 7, 70, 3.6, 2.2, 59], [118, -4.3, 2.3, 61.6, 4.4, 1.9, 58.4], [126, -4.1, 2.1, 58.6, 4.6, 1.9, 58.4], [133, -4.4, 2.5, 59.6, 5.4, 3.3, 59.6], [141, -4.6, 3.6, 61, 4.6, 8.5, 58.6], [LEN, -4.8, 4.2, 61.6, 3.6, 10.5, 58]]);
export const FINALE = {
  name: 'finale', city: true, day: true, len: LEN, title: TITLE,
  say: [[1.4, 'say', 'Kesari', 'Everybody is here. I counted twice. I am not used to it.'], [3.4, 'cue', 'festival'], [6.4, 'say', 'Asha', 'Sit down, Devraj. Nobody is being paid to stand.'], [10.8, 'say', 'Iqbal', 'He eats first. He has always eaten first.'], [14.6, 'say', 'Kesari', 'Tomorrow the whole city will ask what we are worth.'], [18.8, 'say', 'Hedzi', 'Then let us go and earn it.'], [21, 'cue', 'swell'], [23, 'cue', 'fleet'], [27, 'cap', 'They went to work in the morning.', 4.5], [37, 'cap', 'Two names on one tower.', 4], [44.5, 'cap', 'Everything here with wheels on it was paid for.', 5], [55, 'cap', 'A bank that lends to people nobody lends to.', 5], [65, 'cap', 'Forty shops that pay nobody to be left alone.', 5], [76, 'cap', 'Cabs, lorries, nine garages and a newspaper.', 5], [80, 'cue', 'parked'], [87, 'cap', 'One road, and he bought both ends of it.', 5], [101.5, 'cap', 'Iqbal & Son. The bench is still Iqbal’s.', 5], [112, 'cap', 'And the corner where he was left.', 4.6], [118, 'say', 'The girl', 'Is this the house where anybody can come?'], [122, 'say', 'Hedzi', 'Any child. Any hour.'], [125.2, 'say', 'Hedzi', 'Breakfast is at seven.'], [129, 'say', 'Iqbal', 'Who has not eaten?'], [TITLE, 'cue', 'title'], [TITLE + 5, 'cue', 'card 0'], [TITLE + 10, 'cue', 'card 1'], [TITLE + 15, 'cue', 'card 2'], [TITLE + 20, 'cue', 'card 3']],
  /** Evening on the roof; then a year of days; then morning on the corner. */
  sky(t, from) { const eve = from + (((1.1 - from) % 2) + 2) % 2; return t < OUT ? lerp(from, eve, smooth(0, 4.5, t)) : eve + 7.06 * clamp((t - OUT) / (DOWN - OUT), 0, 1); },
  at(t) {
    const cam = along(PATH, t), roof = t < OUT + 5, down = t > DOWN - 6, actors = {}; for (const n of new Set([...Object.keys(ROOF), ...Object.keys(CORNER)])) { const q = roof ? ROOF[n] : down ? CORNER[n] : null; actors[n] = q ? { x: q[0], z: q[1], yaw: q[2], speed: 0, look: 0, ...(roof && { y: TABLE.y + 0.01 }) } : { x: cam[0], z: cam[2], yaw: 0, away: true }; }
    if (roof) { const cup = smooth(17.4, 18.6, t); for (const n of Object.keys(ROOF)) Object.assign(actors[n], { gaze: 0.04, arms: { R: [-0.12, lerp(1.0, 1.36, cup), 0.36] }, hold: n === 'kabir_man' ? 0 : smooth(1, 2, t) * 0.9 }); actors.kesari.look = 0.5 * smooth(6, 7, t) - 0.5 * smooth(10, 11, t); actors.asha.look = -0.6 * smooth(5.6, 6.4, t) + 0.6 * smooth(10, 11, t); actors.hero.look = 0.35 * Math.sin(t * 0.3); }
    if (down) { const kneel = smooth(119.4, 121, t) - smooth(127, 128.6, t); Object.assign(actors.hero, { kneel, gaze: 0.1 * kneel }); actors.munni.gaze = -0.2 * (1 - kneel); actors.kabir.look = Math.sin(t * 0.6) * 0.4; actors.iqbal.look = 0.3 * Math.sin(t * 0.4); }
    ROW.forEach((x, i) => { actors[`row${i}`] = t > OUT + 4 && t < 62 ? { x, z: 5.2, yaw: 0, speed: 0, look: 0 } : { x: cam[0], z: cam[2], yaw: 0, away: true }; }); return { actors, cam };
  },
};
/** What the business is worth at this moment of the flight, and which year it is. from: what he had when it began. */
export function tally(t, from) { if (t < OUT || t > TITLE - 1) return null; const k = clamp((t - OUT - 2) / (DOWN - OUT - 6), 0, 1), a = Math.max(5000, from), sum = k <= 0 ? from : a * (WORTH / a) ** (k ** 0.8), p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, sum))) - 4); return { year: Math.min(10, 1 + Math.floor(k * 10)), sum: rupees(k >= 1 ? WORTH : Math.floor(sum / p) * p) }; }
/** What this player did, and who made what. g: { engines, burned, wheels, clothes, earned, played } */
export function cards(g) { const h = Math.floor(g.played / 3600), m = Math.round((g.played % 3600) / 60), n = (v, one, many) => `${v} ${v === 1 ? one : many}`; return [[`${n(g.engines, 'engine', 'engines')} mended`, `${n(g.burned, 'debt', 'debts')} burned, five ledgers torn, one song finished`], [`${rupees(g.earned)} earned by hand`, `${n(g.wheels, 'vehicle', 'vehicles')} and ${n(g.clothes, 'outfit', 'outfits')} in his name, ${h ? `${n(h, 'hour', 'hours')} ` : ''}${n(m, 'minute', 'minutes')} played`], ['Mayabhai: The Redemption of Childhood', 'The gym is by Kristen Brown, CC BY 4.0. The lettering is Inter, by Rasmus Andersson. Built with Three.js'], ['Thank you for playing', 'The city stays open']]; }
export class Finale {
  constructor() { this.seen = false; }
  /** Both of them are found, and forgiven. */
  static ready(w) { return w.father === 'empire' && !!w.mother; }
  offer(w) { const p = w.pos; return !this.seen && Finale.ready(w) && p.y > LIFT.top - 1 && Math.hypot(p.x - TABLE.x, p.z - TABLE.z) < 6.5 && w.free ? { text: 'Come to the table', short: 'Sit', go: w.go } : null; }
  goal(w) { if (this.seen || !Finale.ready(w)) return null; const p = w.pos, up = p.y > 40; return p.x < 640 ? { head: 'They are all waiting for you', sub: 'At the top of Kesari Tower, in Kharghar', at: null } : up ? { head: 'Come to the table', sub: '', at: { ...TABLE } } : { head: 'They are all waiting for you', sub: 'Take the lift to the roof', at: { x: LIFT.x, y: 0, z: LIFT.z } }; }
  save() { return { seen: this.seen }; }
  load(q) { this.seen = !!q?.seen; }
}
