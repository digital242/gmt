// Takes what scripts/blender/cars.py made into the game: the shapes to public/models, the measurements to src/vehicles/car-data.js.
// Usage: node scripts/cars.mjs FOLDER
import fs from 'node:fs';
import path from 'node:path';
const from = process.argv[2], all = {}; for (const f of fs.readdirSync(from).sort()) { if (f.endsWith('.glb')) fs.copyFileSync(path.join(from, f), `public/models/${f}`); if (f.endsWith('.json')) { const q = JSON.parse(fs.readFileSync(path.join(from, f))); delete q.tris; all[path.basename(f, '.json').replace(/^car_/, '')] = q; } }
fs.writeFileSync('src/vehicles/car-data.js', `// Written by scripts/cars.mjs from what Blender measured. R: wheels. Z: axles. track: where a wheel's middle is. W: half the width. ends: tail and nose.\nexport const CARS = {\n${Object.entries(all).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')},`).join('\n')}\n};\n`); console.log(Object.keys(all).length, 'cars');
