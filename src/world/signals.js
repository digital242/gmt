// The lights at the crossings. Every head is one of a set of copies; only the colours of the lamps ever change.
import * as THREE from 'three';
import { Batch } from './batch.js';
import { CROSS, KERB, light } from './metro-plan.js';
import { lamplit } from './lamplight.js';

const ON = { red: [3.2, 0.25, 0.12], amber: [3, 1.5, 0.12], green: [0.2, 2.6, 0.9] }, OFF = { red: [0.09, 0.02, 0.02], amber: [0.09, 0.06, 0.01], green: [0.01, 0.08, 0.04] }, NAMES = ['red', 'amber', 'green'];
export class Signals {
  constructor(scene) {
    const b = new Batch(), at = []; for (const c of CROSS) for (const [sx, sz, axis, nx, nz] of [[-1, 1, 'z', 0, 1], [1, -1, 'z', 0, -1], [-1, -1, 'x', -1, 0], [1, 1, 'x', 1, 0]]) { const S = Math.sin(c.turn), K = Math.cos(c.turn), from = b.part('m').pos.length, x = 0, z = 0, y = KERB; b.lathe('m', x, y, z, [[0.13, 0], [0.09, 0.3], [0.06, 0.8], [0.05, 4.6]], 0x2c2e30, 8); const px = nx ? 0.17 : 0.22, pz = nx ? 0.22 : 0.17; b.box('m', x - px, y + 3.4, z - pz, x + px, y + 4.75, z + pz, 0x17181a, { skip: '' }); b.box('m', x - px - 0.05, y + 4.75, z - pz - 0.05, x + px + 0.05, y + 4.8, z + pz + 0.05, 0xe0b040, { skip: '' }); { const u = sx * 7.75, v = sz * 7.75, X = c.x + u * K + v * S, Z = c.z - u * S + v * K, p = b.part('m'); for (let i = from; i < p.pos.length; i += 3) for (const [A, ax, az] of [[p.pos, X, Z], [p.nor, 0, 0]]) { const a = A[i], e = A[i + 2]; A[i] = ax + a * K + e * S; A[i + 2] = az - a * S + e * K; } const NX = nx * K + nz * S, NZ = -nx * S + nz * K; at.push({ c, axis, x: X + NX * 0.18, y, z: Z + NZ * 0.18, yaw: Math.atan2(NX, NZ) }); } }
    const [[, g]] = b.geometries(); this.poles = new THREE.Mesh(g, lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))); this.poles.matrixAutoUpdate = false; this.at = at; this.lamps = new THREE.InstancedMesh(new THREE.CircleGeometry(0.135, 14), new THREE.MeshBasicMaterial(), at.length * 3); const o = new THREE.Object3D(); at.forEach((q, i) => NAMES.forEach((_, k) => { o.position.set(q.x, q.y + 4.52 - k * 0.42, q.z); o.rotation.y = q.yaw; o.updateMatrix(); this.lamps.setMatrixAt(i * 3 + k, o.matrix); this.lamps.setColorAt(i * 3 + k, new THREE.Color(0, 0, 0)); })); this.lamps.frustumCulled = false; this.was = ''; scene.add(this.poles, this.lamps); this.c = new THREE.Color();
  }
  update(on, t) { this.poles.visible = this.lamps.visible = on; if (!on) return; const now = CROSS.map((c) => light(c, t)), key = now.map((l) => l.x[0] + l.z[0]).join(''); if (key === this.was) return; this.was = key; this.at.forEach((q, i) => NAMES.forEach((n, k) => { const l = now[q.c.id][q.axis]; this.lamps.setColorAt(i * 3 + k, this.c.setRGB(...(l === n ? ON : OFF)[n])); })); this.lamps.instanceColor.needsUpdate = true; }
}
