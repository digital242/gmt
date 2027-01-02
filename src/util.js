export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
export const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
/** The same number, 0 to 1, for the same place every time. */
export const hash = (x, z, n = 0) => { let h = Math.imul(Math.round(x) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(z) + n * 7919, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
export const rupees = (n) => `Rs ${Math.round(n).toLocaleString('en-IN')}`;
