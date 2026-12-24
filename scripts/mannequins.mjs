// The clothes in the shop window: the same outfits with one triangle in seven, for twenty stands that are only ever looked at.
// Run after build-cast. Uses meshoptimizer (MIT).
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier as M } from 'meshoptimizer';
await M.ready; const io = new NodeIO(), dir = 'public/models/', names = fs.readdirSync(dir).filter((f) => /^(wear|gear)_[a-z]+\.glb$/.test(f) || /^stand_(head|plain)\.glb$/.test(f));
for (const f of names) {
  const doc = await io.read(dir + f), root = doc.getRoot(); let was = 0, now = 0;
  for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
    const pos = p.getAttribute('POSITION').getArray(), idx = new Uint32Array(p.getIndices().getArray()), n = pos.length / 3, art = p.getMaterial().getAlphaMode() === 'MASK'; was += idx.length / 3; if (idx.length < 600) { now += idx.length / 3; continue; }
    const [out] = M.simplify(idx, new Float32Array(pos), 3, Math.floor((idx.length / 3) * (art ? 0.3 : f.startsWith('gear') ? 0.35 : 0.14)) * 3, art ? 0.01 : 0.03, art ? ['LockBorder'] : []), map = new Int32Array(n).fill(-1); let k = 0; for (const i of out) if (map[i] < 0) map[i] = k++;
    for (const s of p.listSemantics()) { const a = p.getAttribute(s), src = a.getArray(), w = src.length / n, dst = new src.constructor(k * w); for (let i = 0; i < n; i++) if (map[i] >= 0) for (let q = 0; q < w; q++) dst[map[i] * w + q] = src[i * w + q]; a.setArray(dst); } p.getIndices().setArray(k > 65535 ? new Uint32Array(out.map((i) => map[i])) : new Uint16Array(out.map((i) => map[i]))); now += out.length / 3;
  }
  const to = dir + (f.startsWith('stand') ? f : `stand_${f.replace(/^wear_|\.glb$/g, '')}.glb`); await io.write(to, doc); console.log(to, was, '→', now, (fs.statSync(to).size / 1024).toFixed(0), 'KB');
}
