// How the loose things look: one drawing for all of a kind.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lamplit } from '../world/lamplight.js';
import { KINDS } from './loose-plan.js';

const paint = (g, hex, k = 1) => { const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r * k, c.g * k, c.b * k], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const turned = (pts, hex, n = 14) => paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), hex), box = (x, y, z, w, h, d, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const MAKE = {
  pot: () => [turned([[0, -0.25], [0.12, -0.25], [0.235, -0.1], [0.245, 0.03], [0.17, 0.15], [0.105, 0.19], [0.15, 0.25], [0.125, 0.25], [0.085, 0.18], [0.0, 0.1]], 0xb5623a), turned([[0.238, -0.02], [0.249, 0.0], [0.24, 0.03]], 0xe0a878)],
  sack: () => [turned([[0, -0.3], [0.2, -0.3], [0.29, -0.16], [0.27, 0.06], [0.16, 0.2], [0.065, 0.23], [0.1, 0.3], [0, 0.29]], 0xc4a878, 12), turned([[0.08, 0.2], [0.095, 0.225], [0.08, 0.25]], 0x7a5a34, 10)],
  crate: () => { const L = [box(0, 0, 0, 0.52, 0.44, 0.52, 0x6a4a2c)]; for (const s of [-1, 1]) { for (const y of [-0.18, 0, 0.18]) L.push(box(0, y, s * 0.27, 0.58, 0.14, 0.035, 0xa87a4a), box(s * 0.27, y, 0, 0.035, 0.14, 0.52, 0x9c7044)); for (const x of [-1, 1]) L.push(box(x * 0.255, 0, s * 0.28, 0.07, 0.5, 0.04, 0x86603a)); for (const x of [-0.19, 0, 0.19]) L.push(box(x, s * 0.235, 0, 0.17, 0.03, 0.56, 0xa07446)); } return L; },
  barrel: () => [turned([[0, 0.41], [0.27, 0.41], [0.285, 0.44], [0.29, 0.42], [0.285, 0.16], [0.3, 0.145], [0.285, 0.13], [0.285, -0.13], [0.3, -0.145], [0.285, -0.16], [0.29, -0.44], [0, -0.44]], 0x2f5d8a, 20), turned([[0.288, 0.1], [0.292, 0.0], [0.288, -0.1]], 0xe8dcc0, 20), turned([[0, 0.425], [0.035, 0.425], [0.035, 0.41]], 0x1c1e20, 8).translate(0.15, 0, 0)],
  bin: () => { const L = [turned([[0, -0.42], [0.2, -0.42], [0.24, 0.34], [0.255, 0.36], [0.24, 0.38], [0.0, 0.42]], 0x4f6a58, 16), turned([[0.215, -0.2], [0.232, -0.18], [0.222, -0.16]], 0x35493c, 16)]; L.push(box(0, 0.3, 0.235, 0.22, 0.1, 0.02, 0x141816)); return L; },
  carton: () => [box(0, 0, 0, 0.46, 0.34, 0.38, 0xb98d5a), box(0, 0.171, 0, 0.462, 0.004, 0.06, 0xe0cba0), box(0, 0, 0.191, 0.06, 0.2, 0.004, 0xe0cba0), box(0, 0, -0.191, 0.06, 0.2, 0.004, 0xe0cba0)],
  tyre: () => [paint(new THREE.TorusGeometry(0.235, 0.1, 8, 20).rotateX(Math.PI / 2).scale(1, 1.05, 1), 0x2a2a2c), turned([[0.318, 0.05], [0.336, 0.0], [0.318, -0.05]], 0x3a3a3d, 20)],
  cone: () => [box(0, -0.285, 0, 0.36, 0.03, 0.36, 0x1c1c1e), turned([[0.145, -0.27], [0.105, -0.06]], 0xe85a1c, 14), turned([[0.105, -0.06], [0.07, 0.12]], 0xf4f0e8, 14), turned([[0.07, 0.12], [0.03, 0.3], [0, 0.3]], 0xe85a1c, 14)],
  shard: () => [box(0, 0, 0, 0.15, 0.026, 0.12, 0xb5623a), box(0.05, 0.012, 0, 0.05, 0.02, 0.12, 0xa0522e)], plank: () => [box(0, 0, 0, 0.54, 0.032, 0.11, 0xa87a4a)], scrap: () => [box(0, 0, 0, 0.32, 0.012, 0.26, 0xb98d5a)],
};
const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
export class LooseView {
  constructor(scene) { this.kinds = {}; this.stamp = -1; const mat = { rough: lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })), sheen: lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 })) }; for (const k of Object.keys(KINDS)) { const g = mergeGeometries(MAKE[k]()); g.computeVertexNormals(); const o = new THREE.InstancedMesh(g, ['barrel', 'bin'].includes(k) ? mat.sheen : mat.rough, 420); o.name = `loose ${k}`; o.count = 0; o.visible = false; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.setColorAt(0, c.set(1, 1, 1)); scene.add(o); this.kinds[k] = o; } }
  update(L, on) {
    if (!on) { for (const o of Object.values(this.kinds)) o.visible = false; this.stamp = -1; return; } if (this.stamp === L.stamp) return; this.stamp = L.stamp; for (const o of Object.values(this.kinds)) o.count = 0;
    for (const it of [...L.near, ...L.bits]) { if (it.gone) continue; const o = this.kinds[it.kind]; if (o.count >= 420) continue; const i = o.count++; o.setMatrixAt(i, m.compose(p.set(it.x, it.y, it.z), q.fromArray(it.q), s)); const t = it.tone; o.setColorAt(i, t > 2 ? c.set(5, 5, 4.6) : c.set(t, t, t)); }
    for (const o of Object.values(this.kinds)) { o.visible = o.count > 0; if (!o.count) continue; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }
  }
}
