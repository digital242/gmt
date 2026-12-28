// A lighter body for a telephone: the same shape with a quarter of the triangles, and none of the points nobody needs any more.
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'three/addons/libs/meshopt_simplifier.module.js';

/** keep: how much of it stays, 0..1. off: how far the surface may move, as a part of its size. */
export async function lighten(geo, keep = 0.25, off = 0.012) {
  await S.ready; const P = geo.attributes.position, n = P.count; if (!geo.index || geo.index.count < 1500) return geo; const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
  const all = new Uint32Array(geo.index.array), [idx] = S.simplify(all, pos, 3, Math.max(300, Math.floor((all.length * keep) / 3) * 3), off, []); if (idx.length > all.length * 0.92) return geo;
  const out = new THREE.BufferGeometry(); if (Object.keys(geo.morphAttributes).length) { for (const [k, a] of Object.entries(geo.attributes)) out.setAttribute(k, a); out.morphAttributes = geo.morphAttributes; out.morphTargetsRelative = geo.morphTargetsRelative; out.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1)); return out; }
  const to = new Int32Array(n).fill(-1), from = []; for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } idx[i] = to[v]; }
  for (const [k, a] of Object.entries(geo.attributes)) { const T = (a.isInterleavedBufferAttribute ? a.data.array : a.array).constructor, z = a.itemSize, arr = new T(from.length * z), src = a.isInterleavedBufferAttribute ? a.data.array : a.array, step = a.isInterleavedBufferAttribute ? a.data.stride : z, o = a.isInterleavedBufferAttribute ? a.offset : 0; for (let i = 0; i < from.length; i++) for (let j = 0; j < z; j++) arr[i * z + j] = src[from[i] * step + o + j]; out.setAttribute(k, new THREE.BufferAttribute(arr, z, a.normalized)); }
  out.setIndex(new THREE.BufferAttribute(from.length < 65536 ? new Uint16Array(idx) : idx, 1)); return out;
}
