// Phase 13 places, as plain numbers: the rider camp on Baagh Pahad, the paraglider
// launch above it, the zipline between two hairpins, the bungee tower at the port,
// and the dirt-track start. Heights were read off the country itself (atlas.js):
// the camp hollow is the flat ground south-east of the cairn, the launch is the
// cairn shoulder, and the cable clears the slope by metres, not by hope.
// Pure data: no rendering, no DOM.

/** The flat hollow below the cairn where the rider group camps. */
export const CAMP = { x: -165, z: -3020, y: 163.1, r: 17 };
/** The high shoulder above the cairn; Mehar takes him up from camp. He runs south and the ground falls away. */
export const LAUNCH = { x: -200, z: -3140, y: 213, yaw: 0 };
/** Zipline: a tall tower on the upper hairpin shoulder to a short one on the lower. */
export const ZIP_A = { x: -239.9, z: -2969.8, ground: 170.4, top: 186.4 };
export const ZIP_B = { x: -201.9, z: -2748.1, ground: 143.1, top: 149.1 };
export const ZIP_SAG = 3;
/** Bungee: a scaffold tower on the quay, its arm out over the water. */
export const BUNGEE = { x: 3646, z: -600, ground: 0.1, anchor: { x: 3632, y: 40, z: -600 } };
/** The dirt track's start, west of Morgaon. */
export const TRACK_START = { x: 60, z: -1700, y: 2.2 };
/** Warm air over the camp hollow and the south slope, for the paraglider. */
export const THERMALS = [
  { x: -165, z: -3020, r: 58, lift: 2.3 },
  { x: -70, z: -2620, r: 76, lift: 1.9 },
  { x: 170, z: -2080, r: 86, lift: 1.6 },
];
/** Where nothing should grow: camp, launch, towers, bungee base, track start. */
export const CLEARINGS = [
  { x: CAMP.x, z: CAMP.z, r: 19 },
  { x: LAUNCH.x, z: LAUNCH.z, r: 12 },
  { x: ZIP_A.x, z: ZIP_A.z, r: 9 },
  { x: ZIP_B.x, z: ZIP_B.z, r: 9 },
  { x: BUNGEE.x, z: BUNGEE.z, r: 11 },
  { x: TRACK_START.x, z: TRACK_START.z, r: 16 },
];
export const inClearing = (x, z, m = 0) => CLEARINGS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m);
