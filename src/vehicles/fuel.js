// Petrol: how much is in each tank, how fast it goes, and what it costs to put some back. Pure logic: no rendering, no DOM.
export const LITRE = 5, RESERVE = 0.15, CAN = 0.25, CAN_FEE = 150;
/** Litres in a full tank, and how many kilometres one litre lasts at an easy pace. */
const tankOf = (S) => (S.wheels === 2 ? { litres: 14, far: 1.7 } : S.sport ? { litres: 60, far: 0.42 } : S.base > 4 ? { litres: 110, far: 0.3 } : { litres: 42, far: 0.6 });
/** Horses, boats and ships go by themselves. */
export const thirsty = (v) => !!v && !v.spec.alive && !v.spec.boat && !v.chauffeur;
export class Fuel {
  constructor(rng = Math.random) { this.rng = rng; this.of = new Map(); this.others = new WeakMap(); this.cues = []; }
  /** id: his own, by name; anybody else's is a surprise. */
  level(v, id) { if (id) return this.of.get(id) ?? 1; if (!this.others.has(v)) this.others.set(v, 0.35 + this.rng() * 0.6); return this.others.get(v); }
  #put(v, id, k) { k = Math.max(0, Math.min(1, k)); if (id) this.of.set(id, k); else this.others.set(v, k); return k; }
  /** metres driven, and whether his foot is on the floor. */
  use(v, id, metres, push) { const T = tankOf(v.spec), was = this.level(v, id), now = this.#put(v, id, was - (metres / 1000 / T.far / T.litres) * (push ? 1.8 : 1)); if (was > RESERVE && now <= RESERVE) this.cues.push('low'); if (was > 0 && now <= 0) this.cues.push('dry'); return now; }
  bill(v, id) { return Math.ceil(((1 - this.level(v, id)) * tankOf(v.spec).litres * LITRE) / 5) * 5; }
  /** As much as he can pay for. Returns what it cost. */
  fill(v, id, money) { const all = this.bill(v, id), sum = Math.min(all, Math.floor(money)); if (sum <= 0) return 0; const was = this.level(v, id); this.#put(v, id, was + (1 - was) * (sum / all)); return sum; }
  add(v, id, k) { this.#put(v, id, this.level(v, id) + k); }
  save() { return [...this.of].map(([id, k]) => [id, +k.toFixed(3)]); }
  load(q) { this.of = new Map((Array.isArray(q) ? q : []).filter((e) => Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1])).map(([id, k]) => [id, Math.max(0, Math.min(1, k))])); this.cues = []; }
}
