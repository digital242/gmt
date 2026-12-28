// What people fight with in Dheradhun: whatever was leaning against the wall. Pure data.
/** long: metres, from the butt. hands: held in both, or in the right. reach, dmg: against the same blow with a lathi, or a bare fist.
 *  effort: how much more breath each swing costs. uses: blows it has left in it once somebody has dropped it. */
export const WEAPONS = {
  lathi:   { name: 'Lathi', long: 1.5, hands: 2, reach: 0, dmg: 1, effort: 1, uses: 14 },
  bat:     { name: 'Cricket bat', long: 0.92, hands: 2, reach: -0.3, dmg: 1.05, effort: 0.95, uses: 16 },
  rod:     { name: 'Iron rod', long: 1.02, hands: 2, reach: -0.22, dmg: 1.2, effort: 1.15, uses: 24 },
  hammer:  { name: 'Sledgehammer', long: 1.08, hands: 2, reach: -0.18, dmg: 1.5, effort: 1.5, uses: 18 },
  // Bhairav's: ebony with a silver head, and what is inside it. And what Rahim teaches with.
  cane:    { name: 'Silver cane', long: 0.94, hands: 1, reach: 0, dmg: 1, effort: 0.7, uses: 20 },
  blade:   { name: 'Cane sword', long: 0.98, hands: 1, reach: 0.12, dmg: 1.25, effort: 0.7, uses: 20 },
  // From the shop on the first avenue. He uses the flat of it.
  katana:  { name: 'Katana', long: 1.0, hands: 2, reach: 0.05, dmg: 1.35, effort: 0.8, uses: 99 },
  knuckles: { name: 'Brass knuckles', long: 0.12, hands: 1, reach: 0, dmg: 1.4, effort: 0.9, uses: 99 },
  kukri:   { name: 'Kukri', long: 0.44, hands: 1, reach: 0.18, dmg: 1.45, effort: 0.9, uses: 99 },
  machete: { name: 'Machete', long: 0.62, hands: 1, reach: 0.28, dmg: 1.55, effort: 1, uses: 99 },
  paper:   { name: 'Yesterday’s news', long: 0.42, hands: 1, reach: 0.15, dmg: 0, effort: 0.2, uses: 99 },
  spanner: { name: 'Spanner', long: 0.46, hands: 1, reach: 0.2, dmg: 1.3, effort: 1.05, uses: 26 },
};
