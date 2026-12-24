// Where the famous places stand: one plot each, cleared of the houses that would have been there. Each has a frame of its own,
// with its front looking along +z of that frame, towards its street or its water. Pure numbers.
export const SITES = [
  { id: 'hotel', kind: 'hotel', name: 'The Samrat Palace Hotel', x: 2826, z: 334, yaw: Math.PI / 2, w: 58, d: 30 },
  { id: 'gate', kind: 'gate', name: 'Sagar Darwaza, the sea gate', x: 2896, z: 342, yaw: Math.PI / 2, w: 62, d: 62 },
  { id: 'station', kind: 'station', name: 'Kharghar Central station', x: 4002, z: -2547, yaw: -0.17, w: 88, d: 42 },
  { id: 'temple1', kind: 'temple', name: 'Shanti temple', x: -308, z: -8.1, yaw: 0, w: 40, d: 46 },
  { id: 'temple2', kind: 'temple', name: 'Surya temple', x: 3035.6, z: -1717, yaw: -0.925, w: 40, d: 46 },
  { id: 'temple3', kind: 'temple', name: 'The hill temple of Nadigaon', x: -365.7, z: -1838.6, yaw: 2.795, w: 36, d: 42 },
  { id: 'mosque1', kind: 'mosque', name: 'The Noor mosque', x: 309.2, z: -71.1, yaw: 2.993, w: 40, d: 46 },
  { id: 'mosque2', kind: 'mosque', name: 'The Jama mosque of Kharghar', x: 2775.5, z: -2096.2, yaw: -1.625, w: 40, d: 46 },
  { id: 'mosque3', kind: 'mosque', name: 'The mosque of Pipalgaon', x: 1302.5, z: -3386.2, yaw: 2.982, w: 36, d: 42 },
  { id: 'church1', kind: 'church', name: 'The church of the good shepherd', sign: 'GOOD SHEPHERD CHURCH', x: -305.9, z: 114.6, yaw: -Math.PI / 2, w: 34, d: 46 },
  { id: 'church2', kind: 'church', name: 'Hope church, Machhi Colony', sign: 'HOPE CHURCH', x: 2424.1, z: -3158.5, yaw: 1.322, w: 34, d: 46 },
  { id: 'church3', kind: 'church', name: 'Saint Mary by the lake', sign: 'SAINT MARY', x: 4065, z: -3254.5, yaw: 2.936, w: 34, d: 46 },
].map((q) => ({ ...q, s: Math.sin(q.yaw), c: Math.cos(q.yaw) }));
export const HOLY = SITES.filter((q) => ['temple', 'mosque', 'church'].includes(q.kind));
/** From the frame of a site to the world, and back. */
export const out = (q, x, z) => ({ x: q.x + x * q.c + z * q.s, z: q.z - x * q.s + z * q.c });
export const into = (q, x, z) => { const a = x - q.x, b = z - q.z; return { x: a * q.c - b * q.s, z: a * q.s + b * q.c }; };
/** The site under this point, if there is one. m: this much round about counts as well. */
export function siteAt(x, z, m = 0) { for (const q of SITES) { if (Math.abs(x - q.x) > 80 || Math.abs(z - q.z) > 80) continue; const p = into(q, x, z); if (Math.abs(p.x) < q.w / 2 + m && Math.abs(p.z) < q.d / 2 + m) return q; } return null; }

/** The sea road: the western shore of the lower city, from here to there. The houses on the water's side of it are gone. */
export const SEA_ROAD = { x0: 2330, x1: 2530, z0: 262, z1: 668 };
