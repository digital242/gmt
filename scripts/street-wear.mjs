// What hangs in Libaas, the clothes shop opposite Rahim's garage: six things for every day and four suits, each cut for the three bodies
// Viraj can have. The patterns are the same ones the rest of the town is dressed in.
export function streetWear({ hero, shoes, top, belt, creases, jeans, chinos, linen, loafers, cable, kurta, suit, arm, lin }) {
  const plain = (base, weave = 0.3) => ({ kind: 'plain', base, weave }), tee = (hue) => top({ sleeve: 0.36, hem: 0.03, collar: 0.006, fit: (p, r, t) => 0.0095 + 0.004 * Math.max(0, Math.min(1, (t.waist + 0.06 * t.H - p[1]) / (0.09 * t.H))), fold: 0.0024, fabric: plain(hue), tile: 0.08, shade: creases(0.24) }), trainers = (hue, sole = 0xf2f0ea) => shoes({ upper: hue, sole, trim: hue, top: 0.004, fit: 0.0085 });
  const checked = (base, motif, accent) => top({ sleeve: 0.96, hem: 0.045, collar: 0.02, fit: 0.0125, fold: 0.0026, fabric: { kind: 'plaid', base, motif, accent, weave: 0.28 }, tile: 0.2, shade: creases(0.22), cuts: [(p, r, t) => (arm.test(r) ? 1 : 0.0065 * t.H - Math.abs(p[0]))], part: (p, r, t) => (!arm.test(r) && p[2] > t.mid(p[1]) && Math.abs(p[0]) < 0.0065 * t.H ? 1 : 0), raise: 0.0014, tint: (p, k) => (k ? [0.84, 0.84, 0.84] : [1, 1, 1]) });
  const jacket = (hue) => top({ sleeve: 0.96, hem: 0.0, collar: 0.024, open: 0.055, fit: 0.0165, fold: 0.0026, cover: false, fabric: { kind: 'denim', base: hue, motif: hue + 0x1a1c20 }, tile: 0.09, shade: creases(0.3) });
  const LOOKS = {
    tee: () => [jeans(0x2b3d5a), belt(0x3a2416), tee(0xf4f2ec), trainers(0xf4f2ee)],
    check: () => [chinos(0xc4ae86), belt(0x4a2f1c), checked(0xe8e4da, 0x8a1f24, 0x2a3a5a), loafers(0x4a2c1a)],
    denim: () => [jeans(0x1d2026), belt(0x17120f), tee(0xf0ece2), jacket(0x3c5678), trainers(0x1a1b1e)],
    knit: () => [jeans(0x2a2d34), cable(0x6e1f2b, 0.012), trainers(0xe8e4da)],
    linen: () => [chinos(0xf0eadc), belt(0x6a4224), ...linen(0x9fbcd8, 0.72), loafers(0x7a4a28)],
    kurta: () => kurta(plain(0xf1e9d8), 0xc49a4a, { trouser: 0xe9dfc9 }),
    grey: () => suit(0x3a3d44, 0xf6f4ef, 0x7a1822), navy: () => suit(0x18243f, 0xf6f4ef, 0x9c3326), ivory: () => suit(0xe4dac4, 0xf7f4ec, 0, { open: 0.045 }), black: () => suit(0x0e0e11, 0xfaf8f4, 0x0c0c0e, { open: 0.038 }),
  };
  /** One white cloth for everything that is one colour, dyed as it is cut. */
  const dye = (g) => { const f = g.fabric; if (f?.kind !== 'plain') return g; const hue = f.base, mine = g.tint; return { ...g, fabric: { kind: 'plain', base: 0xffffff, weave: 0.3 }, tint: (p, q, t) => { const c = lin(hue); return mine ? mine(p, q, t).map((v, i) => v * c[i]) : c; } }; };
  const out = {}; for (const [s, k] of [['', 0], ['_fit', 0.3], ['_buff', 0.58]]) { const h = hero(k); for (const [n, f] of Object.entries(LOOKS)) out[`wear_${n}${s}`] = { ...h, only: 'wear', buttons: null, stud: 0, face: { shape: h.face.shape }, beard: 0, hair: { ...h.hair, style: 'none' }, rings: [], kit: {}, garments: f().map(dye) }; } return out;
}
