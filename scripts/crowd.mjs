// Packs what scripts/blender/crowd.py made into one small GLB for each body: public/models/crowd_NAME.glb, three meshes, one picture.
// Usage: node scripts/crowd.mjs FOLDER   (needs ffmpeg for the pictures)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';

const from = process.argv[2], io = new NodeIO();
for (const f of fs.readdirSync(from).filter((n) => n.endsWith('.json'))) {
  const name = path.basename(f, '.json'), q = JSON.parse(fs.readFileSync(path.join(from, f))), d = new Document(), buf = d.createBuffer(), jpg = path.join(from, `${name}.jpg`); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(from, `${name}.png`), '-q:v', '3', jpg]);
  const mat = d.createMaterial('crowd').setBaseColorTexture(d.createTexture('crowd').setImage(fs.readFileSync(jpg)).setMimeType('image/jpeg')).setRoughnessFactor(0.82).setMetallicFactor(0), scene = d.createScene(); d.getRoot().setExtras({ bones: q.bones });
  const acc = (n, type, a) => d.createAccessor(n, buf).setType(type).setArray(a), pad = (a, n) => { const o = new Int8Array((a.length / 3) * 4); for (let i = 0; i < a.length / 3; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + k])) * 127); void n; return o; };
  q.levels.forEach((l, i) => { const W = new Uint8Array(l.W.length); for (let v = 0; v < W.length; v += 4) { let sum = 0; for (let k = 0; k < 4; k++) sum += W[v + k] = Math.round(l.W[v + k] * 255); W[v] += 255 - sum; } const p = d.createPrimitive().setMaterial(mat).setIndices(acc('i', 'SCALAR', l.P.length / 3 > 65535 ? new Uint32Array(l.I) : new Uint16Array(l.I))).setAttribute('POSITION', acc('p', 'VEC3', new Float32Array(l.P))).setAttribute('NORMAL', acc('n', 'VEC3', new Float32Array(l.N))).setAttribute('TEXCOORD_0', acc('u', 'VEC2', new Float32Array(l.U))).setAttribute('_JOINT', acc('j', 'VEC4', new Uint8Array(l.J))).setAttribute('_WEIGHT', acc('w', 'VEC4', W).setNormalized(true)).setAttribute('_AREA', acc('a', 'SCALAR', new Float32Array(l.A))); scene.addChild(d.createNode(`size ${i}`).setMesh(d.createMesh(`size ${i}`).addPrimitive(p))); }); void pad;
  const out = `public/models/crowd_${name}.glb`; await io.write(out, d); console.log(out, Math.round(fs.statSync(out).size / 1024), 'KB');
}
