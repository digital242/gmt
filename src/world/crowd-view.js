// Draws the crowd. Each of the town's people is walked once through their own steps, the bones are written down in a small
// table, and from then on the graphics card moves as many copies of them as it is asked to: one call for each kind of person.
import * as THREE from 'three';
import { person } from '../player/people.js';
import { SEATS } from '../vehicles/models.js';
import { lamplit } from './lamplight.js';

const WHO = ['town_a', 'town_b', 'town_c', 'town_d', 'town_e', 'town_f'], WALK = 16, RUN = 12, F = { walk: 0, run: 16, stand: 28, call: 30, drive: 31, cower: 32, all: 33 }, V = THREE.Vector3, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new V(0, 1, 0), at = new V(), big = new V();
/** The average colour a piece of cloth has at each point, so that a whole person needs only one material. */
function dye(map) { const i = map.image, c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data, lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return (u, v, o) => { const a = (((Math.floor(((u % 1) + 1) * 64) % 64) + (Math.floor(((v % 1) + 1) * 64) % 64) * 64) * 4); for (let k = 0; k < 3; k++) o[k] = lin(d[a + k] / 255); }; }
/** Every mesh of a person melted into one, with points nearer than `cell` to each other counted as one. */
function melt(root, cell) {
  const pos = [], nor = [], col = [], si = [], sw = [], idx = [], c = [1, 1, 1], v = new V(); root.traverse((o) => {
    if (!o.isSkinnedMesh) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, I = g.attributes.skinIndex, W = g.attributes.skinWeight, tint = o.material.map && U ? dye(o.material.map) : null, seen = new Map(), to = new Uint32Array(P.count), k = o.material.name === 'hair' ? cell * 1.5 : o.material.name === 'eye' || o.material.name === 'metal' ? cell * 0.8 : cell, base = o.material.color;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const key = `${Math.round(v.x / k)},${Math.round(v.y / k)},${Math.round(v.z / k)}`; let n = seen.get(key); if (n === undefined) { n = pos.length / 3; seen.set(key, n); pos.push(v.x, v.y, v.z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); if (tint) tint(U.getX(i), U.getY(i), c); else c[0] = c[1] = c[2] = 1; col.push(c[0] * (C ? C.getX(i) : 1) * base.r, c[1] * (C ? C.getY(i) : 1) * base.g, c[2] * (C ? C.getZ(i) : 1) * base.b); si.push(I.getX(i), I.getY(i), I.getZ(i), I.getW(i)); sw.push(W.getX(i), W.getY(i), W.getZ(i), W.getW(i)); } to[i] = n; }
    const J = g.index; for (let i = 0; i < J.count; i += 3) { const a = to[J.getX(i)], b = to[J.getX(i + 1)], d = to[J.getX(i + 2)]; if (a !== b && b !== d && a !== d) idx.push(a, b, d); }
  });
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['boneAt', si, 4], ['boneBy', sw, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
}
/** Walk them through everything a passer-by ever does, and keep the bones. */
function rehearse(p) {
  const { rig, root } = p; let mesh; root.traverse((o) => { if (o.isSkinnedMesh) mesh ??= o; }); const S = mesh.skeleton, B = S.bones.length, data = new Float32Array(B * 4 * F.all * 4), keep = (f) => { root.updateMatrixWorld(true); S.bones.forEach((b, i) => { m4.multiplyMatrices(b.matrixWorld, S.boneInverses[i]).multiply(mesh.bindMatrix); m4.toArray(data, (f * B + i) * 16); }); };
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); for (let i = 0; i < 12; i++) rig.update({ dt: 0.05, mode: 'walk', speed: 1.3, look: 0 }); for (let f = 0; f < WALK; f++) { rig.phase = f / WALK; rig.update({ dt: 0.0001, mode: 'walk', speed: 1.3, look: 0 }); keep(F.walk + f); } for (let i = 0; i < 12; i++) rig.update({ dt: 0.05, mode: 'walk', speed: 3.6, look: 0 }); for (let f = 0; f < RUN; f++) { rig.phase = f / RUN; rig.update({ dt: 0.0001, mode: 'walk', speed: 3.6, look: 0 }); keep(F.run + f); }
  for (let f = 0; f < 2; f++) { for (let i = 0; i < 16; i++) rig.update({ dt: 0.12, mode: 'stand', speed: 0, look: f ? 0.7 : -0.2 }); keep(F.stand + f); } for (let i = 0; i < 12; i++) rig.update({ dt: 0.05, mode: 'part', speed: 0, look: 0.2, arms: { R: new V(-0.13, 1.5, 0.1).multiplyScalar(rig.k) }, hold: 1 }); keep(F.call); for (let i = 0; i < 12; i++) rig.update({ dt: 0.05, mode: 'drive', seat: SEATS.saloon ?? SEATS.car, wheel: 0, gas: 0, speed: 0, look: 0 }); keep(F.drive); for (let i = 0; i < 12; i++) rig.update({ dt: 0.05, mode: 'part', speed: 0, look: 0, kneel: 1, bow: 1, arms: { L: new V(0.12, 1.02, 0.16).multiplyScalar(rig.k), R: new V(-0.12, 1.02, 0.16).multiplyScalar(rig.k) }, hold: 1 }); keep(F.cower);
  const t = new THREE.DataTexture(data, B * 4, F.all, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
const HEAD = '#include <common>\nattribute vec4 boneAt, boneBy; attribute vec3 act; uniform sampler2D steps; mat4 boneOf(float b, float f){ int x = int(b) * 4, y = int(f); return mat4(texelFetch(steps, ivec2(x, y), 0), texelFetch(steps, ivec2(x + 1, y), 0), texelFetch(steps, ivec2(x + 2, y), 0), texelFetch(steps, ivec2(x + 3, y), 0)); } mat4 poseAt(float f){ return boneOf(boneAt.x, f) * boneBy.x + boneOf(boneAt.y, f) * boneBy.y + boneOf(boneAt.z, f) * boneBy.z + boneOf(boneAt.w, f) * boneBy.w; }';
const wire = (m, tex) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.steps = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <beginnormal_vertex>', 'mat4 pose = poseAt(act.x) * (1.0 - act.z) + poseAt(act.y) * act.z; vec3 objectNormal = mat3(pose) * normal;').replace('#include <begin_vertex>', `${m.isMeshDepthMaterial ? 'mat4 pose = poseAt(act.x) * (1.0 - act.z) + poseAt(act.y) * act.z;' : ''} vec3 transformed = (pose * vec4(position, 1.0)).xyz;`); }; const key = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => `${key()} crowd`; return m; };

const SIZES = [[0.011, 11, 16], [0.026, 34, 70], [0.06, 999, 130]]; // how fine, up to how far, and how many
export class CrowdView {
  constructor(scene) { this.scene = scene; this.kinds = []; this.coming = null; this.scale = 1; }
  /** Rehearsed the first time you come near the city, one person at a time. */
  summon() { this.coming ??= (async () => { for (const [i, n] of WHO.entries()) { const p = await person(n); this.kinds[i] = this.#make(p); await new Promise((r) => setTimeout(r, 0)); } })().catch((e) => console.error('The crowd could not come.', e)); return this.coming; }
  #make(p) {
    const tex = rehearse(p), mat = wire(lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, defines: { PERSON: '' } })), tex), deep = wire(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), tex);
    return SIZES.map(([cell, , most], l) => { const g = melt(p.root, cell), o = new THREE.InstancedMesh(g, mat, most); g.setAttribute('act', new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3)); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.attributes.act.setUsage(THREE.DynamicDrawUsage); o.count = 0; o.frustumCulled = false; o.castShadow = l < 2; o.receiveShadow = true; o.customDepthMaterial = deep; o.name = `crowd ${p.name} ${l}`; this.scene.add(o); return o; });
  }
  begin() { for (const k of this.kinds) if (k) for (const o of k) o.count = 0; }
  /** One more person. f0, f1, k: two moments of the rehearsal and how far between them. */
  put(kind, x, y, z, yaw, f0, f1, k, tone, tall, d) { const K = this.kinds[kind]; if (!K) return; let l = 0; while (l < 2 && (d > SIZES[l][1] * this.scale || K[l].count >= SIZES[l][2])) l++; const o = K[l], i = o.count; if (i >= SIZES[l][2]) return; m4.compose(at.set(x, y, z), q4.setFromAxisAngle(up, yaw), big.setScalar(tall)); o.setMatrixAt(i, m4); o.geometry.attributes.act.setXYZ(i, f0, f1, k); o.instanceColor.setXYZ(i, tone, tone, tone); o.count++; }
  walker(q, d, clock) { const p = q.pos; let a, b, k = 0; if (q.v > 0.25) { const run = q.v > 2.4, n = run ? RUN : WALK, s = run ? F.run : F.walk, f = q.phase * n; a = s + (Math.floor(f) % n); b = s + ((Math.floor(f) + 1) % n); k = f % 1; } else if (q.down) { a = b = F.cower; } else if (q.call && !q.watch) { a = b = F.call; } else { a = F.stand; b = F.stand + 1; k = 0.5 + 0.5 * Math.sin(clock * 0.7 + q.tone * 40); } this.put(q.kind, p.x, p.y, p.z, q.yaw, a, b, k, q.tone, q.tall, d); }
  driver(kind, x, y, z, yaw, tone, d) { this.put(kind, x, y, z, yaw, F.drive, F.drive, 0, tone, 1, d); }
  /** In front of the camera only: the rest need not be drawn at all. */
  update(crowd, eye, clock) { for (const q of crowd.list) { const dx = q.pos.x - eye.x, dz = q.pos.z - eye.z, d = Math.hypot(dx, dz); if (d > 7 && dx * eye.fx + dz * eye.fz < -1) continue; if (d < 0.5) continue; this.walker(q, d, clock); } }
  done() { for (const k of this.kinds) if (k) for (const o of k) { o.visible = o.count > 0; if (!o.count) continue; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = o.geometry.attributes.act.needsUpdate = true; } }
}
