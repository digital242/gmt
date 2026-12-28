// node scripts/animals/build.mjs [names] : sculpts the animals into public/models/beasts/<name>.bin
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import * as LAND from './kinds.mjs';
import { finish } from './sculpt.mjs';
let SEA = {}; try { SEA = await import('./sea.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
const ALL = { ...LAND, ...SEA }, names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ALL), dir = new URL('../../public/models/beasts/', import.meta.url); mkdirSync(dir, { recursive: true });
for (const n of names) {
  const t = Date.now(), q = ALL[n](), S = await finish(q.C, q), size = Math.max(...S[0].pos.map(Math.abs)), parts = [], head = { size, joints: q.joints, lod: [] }; let at = 0; const add = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; parts.push(b, Buffer.alloc(pad)); const o = at; at += b.length + pad; return o; }, u8 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255), s8 = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127);
  for (const s of S) { const n = s.pos.length / 3; if (n > 65535) throw new Error('too many'); head.lod.push({ n, i: s.idx.length, pos: add(Int16Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round((s.pos[(i >> 2) * 3 + (i % 4)] / size) * 32767)))), nor: add(Int8Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 0 : s8(s.nor[(i >> 2) * 3 + (i % 4)])))), w1: add(Uint8Array.from(s.w1, u8)), w2: add(Uint8Array.from(s.w2, u8)), ink: add(Uint8Array.from(s.ink, (v, i) => (i % 4 === 3 ? (v === -2 ? 226 : v < 0 ? 255 : Math.round(v * 200)) : u8(Math.max(0, v) ** (1 / 2.2))))), idx: add(Uint16Array.from(s.idx)) }); }
  const j = Buffer.from(JSON.stringify(head)), jl = Buffer.alloc(4), pad = Buffer.alloc((4 - (j.length % 4)) % 4, 32); jl.writeUInt32LE(j.length + pad.length); const f = new URL(`${n}.bin`, dir); writeFileSync(f, Buffer.concat([jl, j, pad, ...parts])); console.log(n, head.lod.map((l) => `${l.n} points ${l.i / 3} faces`).join(', '), `${Math.round(statSync(f).size / 1024)} KB`, `${Date.now() - t} ms`);
}
