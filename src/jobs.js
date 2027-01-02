// The work: which orders there are, what happens to the covers on the way, and what is paid in the end. No drawing, no sound.
import { CALLBACK } from './install.js';
import { clamp } from './util.js';
export const PER_PALLET = 10, BEST = { dist: 1.15, tall: 0.1 };
const COVERS = [['round covers, 600 mm', 1], ['square covers, 450 mm', 0.9], ['covers, 600 x 450 mm', 1], ['drain gratings', 1.1], ['round covers, 1000 mm', 1.35]];
/** Three orders to choose from. to: [{ stop, len }] with the length of the way in the game's metres. */
export function board(to, T, n, rng = Math.random, scale = 3) {
  const open = [...to].sort((a, b) => a.len - b.len).slice(0, Math.min(to.length, 3 + Math.floor(n / 2))), out = [], many = Math.min(3, open.length); while (out.length < many) { const q = open.splice(n === 0 && !out.length ? 0 : Math.floor(rng() * open.length), 1)[0], [what, k] = COVERS[Math.floor(rng() * COVERS.length)], pallets = clamp(Math.ceil(T.load * (0.5 + rng() * 0.5)), 2, T.load), urgent = n > 0 && rng() < 0.3; out.push({ to: q.stop, len: q.len, km: (q.len * scale) / 1000, what, pallets, covers: pallets * PER_PALLET, urgent, time: Math.round((q.len / ((urgent ? 7.2 : 5.2) + Math.min(2.6, q.len / 3500)) + 75) / 5) * 5, pay: Math.round(((180 + q.len * 0.16 + pallets * k * 55 + (q.len * pallets * k) / 60) * (urgent ? 1.35 : 1)) / 10) * 10 }); } return out;
}
/** How well the ropes are pulled: 0 loose, 1 perfect. at: where the needle stood, 0..1; the green is in the middle. */
export const pull = (at) => clamp(1 - Math.max(0, Math.abs(at - 0.5) - 0.06) / 0.3, 0, 1);
export class Cargo {
  constructor(tie = 1) { this.tie = tie; this.whole = 100; this.moving = 0; }
  /** along, across: how hard the truck is braking and turning, in m/s². Well tied covers bear more. Returns true while they slide. */
  ride(dt, along, across) { const bear = 3.6 + this.tie * 3, f = Math.hypot(along * 0.85, across), over = f - bear; this.moving += ((over > 0 ? 1 : 0) - this.moving) * Math.min(1, dt * 8); if (over > 0) this.whole = Math.max(0, this.whole - Math.min(4, over) * dt * (3.2 - this.tie * 1.6)); return over > 0; }
  hit(speed) { const n = Math.max(0, speed - 1.2) * (1.5 - this.tie * 0.6); this.whole = Math.max(0, this.whole - n); return n; }
}
/** How the truck stands in the bay. p: its place in the bay's own frame, yaw: how it is turned there. */
export function parked(p, yaw, bay, T) { const x = Math.abs(p.x - bay.x), z = Math.abs(p.z - bay.z), a = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))), turned = Math.min(a, Math.PI - a), inside = x < bay.w / 2 - T.wide / 2 + 0.55 && z < Math.max(1.3, bay.l / 2 - T.len / 2 + 0.9) && turned < 0.3; return { inside, off: x, turned, far: z, backed: a < Math.PI / 2, score: inside ? Math.round(clamp(1 - x / 1.1 - turned / 0.5, 0, 1) * 100) : 0 }; }
/** The bill. */
export function settle(job, { whole, left, park, backed, counted, safety, repair = 0 }) {
  const rows = [['Delivery', job.pay]], hurt = Math.round((job.pay * (100 - whole)) / 100 / 1.25), late = left < 0 ? Math.min(0.4, 0.1 + -left / 300) : 0; if (hurt > 0) rows.push([`Damage, ${Math.round(100 - whole)}%`, -hurt]); if (late) rows.push(['Late', -Math.round(job.pay * late)]); else if (left > 20) rows.push(['On time', Math.round(job.pay * 0.08)]); if (park >= 60) rows.push([backed ? 'Reversed in cleanly' : 'Parked cleanly', Math.round(job.pay * (backed ? 0.12 : 0.06) * (park / 100))]); if (!counted) rows.push(['Wrong count on the note', -60]); if (whole > 99.5) rows.push(['Not a scratch', Math.round(job.pay * 0.1)]); const safe = Math.round(rows.reduce((a, r) => a + r[1], 0) * (0.5 - safety / 200)); if (safe > 0) rows.push([`Safety rating ${Math.round(safety)}`, -safe]); if (repair) rows.push(['Repair of the truck', -repair]); return { rows, total: Math.max(0, rows.reduce((a, r) => a + r[1], 0)) };
}
/** A drain channel to bring and to lay. cells: how many pieces of a metre. */
export function laying(stop, len, cells, T, scale = 3) { const pallets = Math.min(T.load, 4); return { fit: cells * 65, cells, to: stop, len, km: (len * scale) / 1000, what: 'drain channel pieces with gratings', pallets, covers: cells, urgent: false, time: Math.round((len / (5.2 + Math.min(2.6, len / 3500)) + 90) / 5) * 5, pay: Math.round((180 + len * 0.16 + pallets * 55 + (len * pallets) / 60) / 10) * 10 }; }
/** The bill when the channel has been laid as well. */
export function settleFit(job, trip, quality, faults) { const rows = [...settle(job, { ...trip, counted: true }).rows, [`Laying the channel, ${quality}%`, Math.round((job.fit * quality) / 100)]]; if (quality >= 95 && !faults) rows.push(['Not one mistake', Math.round(job.fit * 0.2)]); if (faults) rows.push([faults === 1 ? 'One thing to put right' : `${faults} things to put right`, -Math.round(job.fit * 0.08 * faults)]); if (quality < CALLBACK) rows.push(['Crew called back', -Math.round(job.fit * 0.4)]); return { rows, total: Math.max(0, rows.reduce((a, r) => a + r[1], 0)) }; }
/** What Kavita at dispatch says, and when: after so many deliveries. The story begins here. */
export const STORY = [
  ['Welcome, Arjun. I am Kavita, dispatch. Your first load is a short one. Tie it well, drive gently, and reverse into the bay if you can.', 'Ninety days to the monsoon. Every cover we deliver closes a hole before the water comes.'],
  ['Good first run. Strange thing: that distributor ordered forty covers last week, and the street outside still has open holes.', 'They say the old iron ones disappear at night. Nobody steals ours. There is no scrap value in FRP.'],
  ['Two more holes open near your route, Arjun. Same size, same night. Keep your eyes open.', 'Your father drew drains for the corporation, no? There is an old notebook with his name in our store room.'],
  ['I looked in that notebook. Somebody has torn out the pages for Turbhe and Vashi.', 'Be careful who you ask about it.'],
  ['A scrap truck was seen on the Thane Belapur Road last night, without lights. Three covers gone.', 'The name people give is Loha Seth. I am not so sure.'],
];
