// Takes what scripts/blender/bikes.py made into the game: the shapes to public/models, the measurements to src/vehicles/bike-data.js.
// Usage: node scripts/bikes.mjs FOLDER
import fs from 'node:fs';
import path from 'node:path';
const from = process.argv[2], all = {}; for (const f of fs.readdirSync(from).sort()) { if (f.endsWith('.glb')) fs.copyFileSync(path.join(from, f), `public/models/${f}`); if (f.endsWith('.json')) { const q = JSON.parse(fs.readFileSync(path.join(from, f))); delete q.tris; delete q.hold; all[path.basename(f, '.json')] = q; } }
fs.writeFileSync('src/vehicles/bike-data.js', `// Written by scripts/bikes.mjs from what Blender measured. head: the steering head [y, z]. axle: the front axle, seen from it. R: wheels.\nexport const BIKES = {\n${Object.entries(all).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')},`).join('\n')}\n};\n`); console.log(Object.keys(all).length, 'machines');
