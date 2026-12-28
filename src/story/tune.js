// The family garage as a workshop for whatever he rides: paint and finish, wheels, light under the floor, pipe, engine, brakes, ride height and
// what the number plate says. Numbers and names only: what it looks like is in vehicles/custom.js.
export const PAINTS = [['Factory', null], ['Chalk', 0xf2efe6], ['Coal', 0x101113], ['Taxi yellow', 0xf6c400], ['Brick', 0xb3241c], ['Rust orange', 0xd9591a], ['Marigold', 0xf39a12], ['Parrot', 0x3f9b2f], ['Bottle', 0x0f4a33], ['Peacock', 0x0b6f86], ['Truck blue', 0x1c4fb0], ['Ink', 0x131a3c], ['Brinjal', 0x4a1c5c], ['Rani pink', 0xd61a6c], ['Gun', 0x4b5157], ['Sand', 0xc2a26c]];
export const FINISH = [{ id: 'gloss', name: 'Gloss', price: 0 }, { id: 'metal', name: 'Metallic', price: 250 }, { id: 'matte', name: 'Matte', price: 350 }, { id: 'pearl', name: 'Pearl', price: 600 }, { id: 'chrome', name: 'Mirror', price: 1500 }];
export const RIMS = [['Factory', null, 0], ['Black', 0x0d0e10, 150], ['White', 0xeceae4, 150], ['Gold', 0xc7962f, 400], ['Bronze', 0x7d5230, 300], ['Red', 0xb51f1a, 250], ['Blue', 0x1d4fae, 250]];
export const GLOW = [['None', null, 0], ['White', 0xffffff, 500], ['Yellow', 0xffc400, 500], ['Red', 0xff2a1a, 500], ['Blue', 0x2a6bff, 500], ['Green', 0x22e06a, 500], ['Pink', 0xff2a9a, 500]];
export const PIPES = [{ name: 'Factory', price: 0, bang: 0, deep: 1 }, { name: 'Free flow', price: 400, bang: 0.35, deep: 0.92 }, { name: 'Straight through', price: 900, bang: 1, deep: 0.84 }];
export const STAGES = [{ name: 'Factory', price: 0, k: 1 }, { name: 'Stage 1', price: 600, k: 1.1 }, { name: 'Stage 2', price: 1500, k: 1.22 }, { name: 'Stage 3', price: 3200, k: 1.36 }];
export const BRAKES = [{ name: 'Factory', price: 0, k: 1 }, { name: 'Sport', price: 350, k: 1.22 }, { name: 'Race', price: 900, k: 1.45 }], TYRES = [{ name: 'Street', price: 0, k: 1 }, { name: 'Soft', price: 400, k: 1.15 }, { name: 'Race', price: 1000, k: 1.3 }];
export const HEIGHT = [{ name: 'High', price: 200, y: 0.05 }, { name: 'Factory', price: 0, y: 0 }, { name: 'Low', price: 300, y: -0.045 }, { name: 'On the floor', price: 700, y: -0.08 }], PAINT_PRICE = 150, PLATE_PRICE = 100;
export const PLAIN = Object.freeze({ paint: 0, finish: 0, rims: 0, glow: 0, pipe: 0, engine: 0, brakes: 0, tyres: 0, height: 1, plate: '' });
/** The rows of the workshop: [key, name, group, choices as { name, price, swatch }]. */
export const SHEET = [
  ['paint', 'Paint', 'Body', PAINTS.map(([name, hex], i) => ({ name, price: i ? PAINT_PRICE : 0, swatch: hex }))], ['finish', 'Finish', 'Body', FINISH], ['height', 'Ride height', 'Body', HEIGHT],
  ['rims', 'Wheels', 'Wheels and light', RIMS.map(([name, hex, price]) => ({ name, price, swatch: hex }))], ['glow', 'Under light', 'Wheels and light', GLOW.map(([name, hex, price]) => ({ name, price, swatch: hex }))],
  ['engine', 'Engine', 'Power', STAGES], ['pipe', 'Exhaust', 'Power', PIPES], ['brakes', 'Brakes', 'Power', BRAKES], ['tyres', 'Tyres', 'Power', TYRES],
];
const LIMIT = Object.fromEntries(SHEET.map(([k, , , c]) => [k, c.length]));
/** Letters and figures, ten at the most. */
export const lettered = (t) => String(t ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trimStart().slice(0, 10);
export const sound = (q) => { const o = { ...PLAIN }; for (const k in LIMIT) if (Number.isInteger(q?.[k]) && q[k] >= 0 && q[k] < LIMIT[k]) o[k] = q[k]; o.plate = lettered(q?.plate); return o; };
export class Tuning {
  constructor() { this.of = new Map(); this.jobs = 0; }
  get(id) { return this.of.get(id) ?? PLAIN; }
  /** What it costs to go from how it is now to how he wants it. Things he has had before cost again: paint is paint. */
  cost(id, want) { const now = this.get(id); let n = 0; for (const [k, , , c] of SHEET) if (want[k] !== now[k]) n += c[want[k]].price; if (want.plate !== now.plate && want.plate) n += PLATE_PRICE; return n; }
  same(id, want) { const now = this.get(id); return [...Object.keys(LIMIT), 'plate'].every((k) => want[k] === now[k]); }
  fit(id, want, pay) { const q = sound(want); if (this.same(id, q)) return 'same'; if (!pay(this.cost(id, q))) return 'poor'; this.of.set(id, q); this.jobs++; return 'done'; }
  /** What it does to the way it goes. */
  force(id) { const q = this.get(id); return { power: STAGES[q.engine].k, brake: BRAKES[q.brakes].k, grip: TYRES[q.tyres].k, bang: PIPES[q.pipe].bang, deep: PIPES[q.pipe].deep }; }
  save() { return { jobs: this.jobs, of: [...this.of] }; }
  load(q) { this.jobs = Math.max(0, +q?.jobs || 0); this.of = new Map((Array.isArray(q?.of) ? q.of : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string').map(([id, v]) => [id, sound(v)])); }
}
