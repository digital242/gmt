// The last step of a build: every model in dist is written again with its numbers packed by meshoptimizer (Arseny Kapoulkine, MIT). Nothing is
// rounded, so nothing looks different; they are only smaller to fetch. What has been packed before is kept in node_modules/.packed.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';

const dir = 'dist/models/', keep = 'node_modules/.packed/', RULES = 'v1';
if (isMainThread) {
  if (!fs.existsSync(dir)) process.exit(0); fs.mkdirSync(keep, { recursive: true }); const files = fs.readdirSync(dir).filter((f) => f.endsWith('.glb')), size = () => files.reduce((a, f) => a + fs.statSync(dir + f).size, 0), was = size(), t = Date.now(), N = 4;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: files.filter((_, k) => k % N === i) }); w.on('error', no); w.on('exit', (c) => (c ? no(new Error(`packing stopped: ${c}`)) : ok())); })));
  console.log(`models packed: ${(was / 1048576).toFixed(0)} MB to ${(size() / 1048576).toFixed(0)} MB in ${((Date.now() - t) / 1000).toFixed(1)} s`);
} else {
  await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  for (const f of workerData) {
    const raw = fs.readFileSync(dir + f), at = path.join(keep, `${createHash('sha256').update(RULES).update(raw).digest('hex').slice(0, 24)}.glb`); if (!fs.existsSync(at)) { const doc = await io.readBinary(new Uint8Array(raw)); if (!doc.getRoot().listMeshes().length) { fs.copyFileSync(dir + f, at); continue; } doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const out = await io.writeBinary(doc); fs.writeFileSync(at, out.length < raw.length ? out : raw); } fs.copyFileSync(at, dir + f);
  } void parentPort;
}
