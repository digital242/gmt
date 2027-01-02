// Real ground heights, from the open "terrain tiles" (Terrarium PNG, heights packed in the colours).
import { writeFileSync } from 'node:fs';
const Z = 12, n = 2 ** Z, X = (lon) => Math.floor(((lon + 180) / 360) * n), Y = (lat) => { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n); };
const jobs = []; for (let x = X(72.765); x <= X(73.205); x++) for (let y = Y(19.305); y <= Y(18.86); y++) jobs.push([x, y]);
await Promise.all(jobs.map(async ([x, y]) => { const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`); if (!r.ok) throw new Error(`${x} ${y} ${r.status}`); writeFileSync(`map-source/height/${x}_${y}.png`, Buffer.from(await r.arrayBuffer())); })); console.log(jobs.length, 'tiles');
