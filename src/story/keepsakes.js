// Easter eggs: sixteen small keepsakes hidden where the story happened. A gold ring glints
// near each one; press E to pick it up. Half found pays a little; all sixteen pays properly
// and earns a line on the phone. Pure logic: no rendering, no DOM.
export const EGGS = [
  { id: 'spanner', name: 'Rahim’s first spanner', x: 28, z: 47, hint: 'In the family garage', line: 'The handle is polished where his thumb goes. Forty years of thumbs.' },
  { id: 'cold-tea', name: 'A cold cup of tea', x: 2, z: 29, hint: 'On the square', line: 'Ordered five years ago. Kartik kept the receipt.' },
  { id: 'anklet', name: 'A brass anklet', x: 3, z: 20, hint: 'By the stepwell', line: 'Somebody small wore this, a long way down and a long time ago.' },
  { id: 'kite', name: 'A paper kite', x: -60, z: 20, hint: 'At the haveli', line: 'Red and yellow, tail of somebody’s old shirt. It still wants the wind.' },
  { id: 'cover', name: 'A Thermodrain cover', x: 2635, z: 4, hint: 'In the lion square', line: 'Cast iron, made to be driven over forever. Somebody’s name is under it. Not his.' },
  { id: 'ledger-page', name: 'A torn ledger page', x: 2644, z: 16, hint: 'Before Kesari’s tower', line: 'Page one: Rahim, garage. Paid three times over. Framed copies exist.' },
  { id: 'chequer', name: 'A chequered flag', x: 3590, z: -112, hint: 'At the circuit gantry', line: 'They spelled his name right on the wall. The flag is just cloth.' },
  { id: 'rope', name: 'A length of bungee rope', x: 3646, z: -594, hint: 'On the port quay', line: 'It stretches. So did he. Three point six g of stretching.' },
  { id: 'neon', name: 'A spare neon tube', x: 3095, z: -2862, hint: 'Outside Club Raat Rani', line: 'One in seven buzzes. This is the seventh. It hums in B flat.' },
  { id: 'chai-glass', name: 'Kamla bai’s chai glass', x: 3030, z: -1572, hint: 'In Lal Basti', line: 'Washed, kept, and lent only to people who come back.' },
  { id: 'prayer-flag', name: 'A prayer flag', x: -188, z: -3074, hint: 'At the summit cairn', line: 'The wind reads it so nobody else has to.' },
  { id: 'camp-mug', name: 'The Baagh Riders’ mug', x: -165, z: -3014, y: 163.1, hint: 'At the riders’ camp', line: 'Dented by a fall off a dirt bike. Jassi says it was the bike’s fault.' },
  { id: 'tunnel-bolt', name: 'A tunnel bolt', x: -166.6, z: -2930, hint: 'In the Baagh Pahad tunnel', line: 'Twenty-one ribs hold the mountain up. This one is spare. Probably.' },
  { id: 'desert-marker', name: 'A red-topped marker', x: 4871, z: -990, hint: 'On the desert road', line: 'It points at nothing for miles, then everything at once: the base gate.' },
  { id: 'notice', name: 'A notice-board pin', x: 370, z: -18, hint: 'At Dheradhun thana', line: 'It held up work for the city. Sergeant Shinde keeps spares.' },
  { id: 'weighbridge', name: 'A weighbridge ticket', x: 2859, z: -1285, hint: 'At the garbage depot', line: 'Six stops, one wagon, Rs 780. Mangal signed it twice.' },
];
export const HALF_REWARD = 5000, ALL_REWARD = 25000;
export class Keepsakes {
  constructor() { this.found = new Set(); this.paidHalf = false; this.paidAll = false; }
  get count() { return this.found.size; }
  get total() { return EGGS.length; }
  get complete() { return this.found.size >= EGGS.length; }
  /** The unfound keepsake within reach of a position, or null. Height only counts where set. */
  near(pos, reach = 2.6) {
    return EGGS.find((e) => !this.found.has(e.id) && Math.hypot(e.x - pos.x, e.z - pos.z) < reach && (e.y === undefined || Math.abs(e.y - pos.y) < 8)) ?? null;
  }
  /** Pick one up. Returns { egg, reward } — reward is paid once at half and once at all. */
  collect(id) {
    const egg = EGGS.find((e) => e.id === id);
    if (!egg || this.found.has(id)) return null;
    this.found.add(id);
    let reward = 0;
    if (!this.paidHalf && this.count >= Math.ceil(EGGS.length / 2)) { this.paidHalf = true; reward += HALF_REWARD; }
    if (!this.paidAll && this.complete) { this.paidAll = true; reward += ALL_REWARD; }
    return { egg, reward };
  }
  save() { return { found: [...this.found], paidHalf: this.paidHalf, paidAll: this.paidAll }; }
  load(q) {
    this.found = new Set(Array.isArray(q?.found) ? q.found.filter((id) => EGGS.some((e) => e.id === id)) : []);
    this.paidHalf = !!q?.paidHalf; this.paidAll = !!q?.paidAll;
  }
  static good(q) {
    return !!q && Array.isArray(q.found) && q.found.every((id) => EGGS.some((e) => e.id === id))
      && typeof q.paidHalf === 'boolean' && typeof q.paidAll === 'boolean';
  }
}
