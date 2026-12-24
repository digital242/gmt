// Draws the traffic: one call for each part of each kind of car, however many of them there are.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeAuto, makeTempo } from './fleet.js';
import { SEATS, vehicleMaterials } from './models.js';
import { fetchBike, here } from './bikes.js';
import { COMMUTERS, makeCommuter } from './commuters.js';
import { BODIES, STREET } from './car-plan.js';
import { bodyOf, carHere, fetchCar, inTraffic } from './cars.js';
import { COATS, makeBus } from './motors.js';
import { makeHelmet } from '../player/helmet.js';

const KIND = { ...Object.fromEntries([...Object.entries(BODIES).map(([k, q]) => [k, q.coats]), ...STREET.map((q) => [q.id, q.coats])].map(([k, coats]) => [k, { make: () => inTraffic(k), coats, car: bodyOf(k) }])), bus: { make: () => makeBus(0, true), coats: COATS.bus }, rickshaw: { make: () => makeAuto(0) }, van: { make: () => makeTempo(true, 0) }, ...Object.fromEntries(COMMUTERS.map((c, i) => [c.id, { make: () => makeCommuter(i, 0, true), coats: c.coats, two: c.scooter ? 'scoot' : 'ride' }])) }, HATS = 60, HUES = [0xf0ece0, 0x1a1b1e, 0xb0281e, 0x24487a, 0xe08a1c, 0x3a5a40].map((h) => new THREE.Color(h)), MOST = 18;
const m = new THREE.Matrix4(), w = new THREE.Matrix4(), n = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), bent = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), c = new THREE.Color();
/** Small machines are drawn in two paints and a lamp: from across a road nobody can tell rubber from leather. */
let plainOne = null; const PLAIN = () => (plainOne ??= Object.values(vehicleMaterials()).find((o) => o.name === 'vehicle dark'));
export const KHAKI = { top: 0xb8955c, low: 0xa8854e, hat: 'capp', dye: 0, id: 0 };
/** What is made in code and what is made in Blender keep their numbers differently: before they are joined, they are written the same way. */
function alike(g, car) { if (!car) return g; g.deleteAttribute('uv'); for (const [k, T, m] of [['normal', Int8Array, 127], ['color', Uint16Array, 65535]]) { const a = g.attributes[k]; if (a.array instanceof T && !a.isInterleavedBufferAttribute && a.itemSize === 3) continue; const out = new T(a.count * 3); for (let i = 0; i < a.count; i++) { out[i * 3] = a.getX(i) * m; out[i * 3 + 1] = a.getY(i) * m; out[i * 3 + 2] = a.getZ(i) * m; } g.setAttribute(k, new THREE.BufferAttribute(out, 3, true)); } return g; }
export class TrafficView {
  constructor(scene) { this.scene = scene; this.kinds = {}; }
  #kind(k) {
    if (this.kinds[k]) return this.kinds[k]; const K = KIND[k]; if (K.two && !here(k)) { fetchBike(k).catch(() => {}); return null; } if (K.car && !carHere(K.car)) { fetchCar(K.car).catch(() => {}); return null; } const v = K.make(), sets = new Map(), wheels = (v.wheelAt?.map((q) => new THREE.Vector3(...q)) ?? v.wheels.map((h) => h.position.clone())), roll = new Map(), add = (map, o, mat) => { if (!o.isMesh || !o.visible || o.geometry.type === 'PlaneGeometry') return; const g = alike(o.geometry.clone().applyMatrix4(mat), K.car), few = K.two || K.car, plain = few && !/paint|lamp|glass/.test(o.material.name) ? PLAIN() : few && map === roll ? PLAIN() : o.material; if (K.two && /glass/.test(o.material.name)) return; if (!map.has(plain)) map.set(plain, []); map.get(plain).push(g); }; v.root.updateMatrixWorld(true); if (K.two) { const not = new Set(); for (const g of [v.front, v.rear, v.stand]) g.traverse((o) => not.add(o)); v.body.traverse((o) => not.has(o) || add(sets, o, o.matrixWorld)); } else v.body.traverse((o) => add(sets, o, o.matrixWorld)); const tyre = K.two ? v.rear : v.wheels[0].userData.tyre, inv = tyre.matrixWorld.clone().invert(); tyre.traverse((o) => add(roll, o, inv.clone().multiply(o.matrixWorld)));
    const make = (map, most, tint) => [...map].map(([mat, list]) => { const o = new THREE.InstancedMesh(mergeGeometries(list), mat, most); o.count = 0; o.frustumCulled = false; o.castShadow = !/glass|lamp/.test(mat.name); o.receiveShadow = o.castShadow; if (!o.castShadow) o.renderOrder = 3; if (tint && /paint/.test(mat.name)) { o.tint = true; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3); } this.scene.add(o); return o; }); return (this.kinds[k] = { body: make(sets, MOST, !!K.coats), wheels: make(roll, MOST * wheels.length, false), at: wheels, coats: K.coats?.map((h) => new THREE.Color(h)), front: K.two ? [true, false] : v.wheels.map((h) => h.userData.front), two: K.two });
  }
  /** One more helmet, on somebody who has one. brow: where the head is, from the wheels. */
  #hat(v, brow) { if (!brow) return; if (!this.hats) { const src = makeHelmet('plain'), sets = new Map(); src.updateMatrixWorld(true); src.traverse((o) => { if (o.isMesh) sets.set(o.material, o.geometry); }); this.hats = [...sets].map(([mat, geo]) => { const o = new THREE.InstancedMesh(geo, mat, HATS); o.count = 0; o.frustumCulled = false; if (mat.name === 'vehicle paint') { o.tint = true; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HATS * 3).fill(1), 3); } this.scene.add(o); return o; }); } const i = this.hats[0].count; if (i >= HATS) return; const s = Math.sin(v.yaw), k = Math.cos(v.yaw); w.compose(at.set(v.pos.x + brow.x * k + brow.z * s, v.pos.y + brow.y, v.pos.z - brow.x * s + brow.z * k), q.setFromEuler(e.set(0, v.yaw, 0)), one); for (const o of this.hats) { o.setMatrixAt(i, w); if (o.tint) o.setColorAt(i, HUES[(v.id + v.k) % HUES.length]); o.count++; } }
  /** Make one more of the kinds ready, before it is met in the street. Returns true when all of them are. */
  warm() { const k = Object.keys(KIND).find((q) => !this.kinds[q]); if (!k) return true; const K = this.#kind(k); if (!K) return false; for (const o of [...K.body, ...K.wheels]) o.visible = false; return false; }
  update(traffic, eye, crowd) {
    for (const o of this.hats ?? []) o.count = 0;
    for (const k of Object.values(this.kinds)) for (const o of [...k.body, ...k.wheels]) o.count = 0;
    for (const v of traffic.list) {
      const dx = v.pos.x - eye.x, dz = v.pos.z - eye.z, d = Math.hypot(dx, dz); if (d > 12 && dx * eye.fx + dz * eye.fz < -6) continue; const K = this.#kind(v.kind); if (!K) continue; const i = K.body[0].count; if (i >= MOST) continue; m.compose(at.set(v.pos.x, v.pos.y + 0.012, v.pos.z), q.setFromEuler(e.set(v.dive + (v.tilt ?? 0), v.yaw, v.lean ?? 0)), v.dent ? bent.set(1, 1, 1 - 0.08 * v.dent) : one); for (const o of K.body) { o.setMatrixAt(i, m); if (o.tint) o.setColorAt(i, K.coats[v.k % K.coats.length]); o.count++; }
      if (d < 70) K.at.forEach((p, j) => { w.compose(p, q.setFromEuler(e.set((p.x < 0 ? -1 : 1) * v.spin, (p.x < 0 ? Math.PI : 0) + (K.front[j] ? -v.steer : 0), 0)), one); n.multiplyMatrices(m, w); for (const o of K.wheels) { o.setMatrixAt(o.count, n); } for (const o of K.wheels) o.count++; });
      if (d < 60 && crowd && K.two && v.state !== 'left') { crowd.rider(v.who, v.pos.x, v.pos.y, v.pos.z, v.yaw, v.tone, d, K.two); if (v.hat && v.who !== 0 && v.who !== 4) this.#hat(v, crowd.brow(v.who, K.two)); } else if (d < 48 && crowd && v.state !== 'left' && v.state !== 'wreck') { const S = SEATS[v.kind] ?? SEATS.saloon, base = SEATS.saloon; at.set(S.hip[0] - base.hip[0], S.hip[1] - base.hip[1], S.hip[2] - base.hip[2]).applyMatrix4(m); crowd.driver(v.who, at.x, at.y, at.z, v.yaw, v.tone, d, v.kind === 'police' ? KHAKI : null); }
    }
    for (const o of this.hats ?? []) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } }
    for (const k of Object.values(this.kinds)) for (const o of [...k.body, ...k.wheels]) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } }
  }
}
