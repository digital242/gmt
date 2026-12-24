// Lays the shade worked out by scripts/blender/shade.py over the colours of each person, once. Usage: node scripts/shade.mjs FOLDER
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
const from = process.argv[2], io = new NodeIO(), DEEP = { skin: 0.62, cloth: 0.7, leather: 0.6, eye: 0.25, hair: 0.3 };
for (const f of fs.readdirSync(from).filter((n) => n.endsWith('.f32'))) {
  const name = path.basename(f, '.f32'), file = `public/models/${name}.glb`, d = await io.read(file); if (d.getRoot().getExtras().shaded) { console.log(name, 'has been shaded before'); continue; } const b = fs.readFileSync(path.join(from, f)), A = new Float32Array(b.buffer, b.byteOffset, b.length / 4), G = new Map(), key = (x, y, z) => `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`; for (let i = 0; i < A.length; i += 4) { const k = key(A[i], A[i + 1], A[i + 2]), q = G.get(k); if (q) { q[0] += A[i + 3]; q[1]++; } else G.set(k, [A[i + 3], 1]); }
  let hit = 0, all = 0; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const P = p.getAttribute('POSITION'), C = p.getAttribute('COLOR_0'), deep = Object.entries(DEEP).find(([k]) => p.getMaterial().getName().startsWith(k))?.[1] ?? 0.5; if (!C) continue; const v = [], c = []; for (let i = 0; i < P.getCount(); i++) { P.getElement(i, v); all++; const q = G.get(key(...v)); if (!q) continue; hit++; const a = Math.min(1, (q[0] / q[1]) * 1.15), k = 1 - deep * (1 - a) ** 1.15; C.getElement(i, c); for (let j = 0; j < 3; j++) c[j] *= j === 0 && deep === 0.62 ? k ** 0.72 : k; C.setElement(i, c); } }
  if (hit < all * 0.9) { console.log(name, `only ${hit} of ${all}: left alone`); continue; } d.getRoot().setExtras({ ...d.getRoot().getExtras(), shaded: true }); await io.write(file, d); console.log(name, hit, all);
}
