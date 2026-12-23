// Draws the traffic: one call for each part of each kind of car, however many of them there are.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeAuto, makeTempo } from './fleet.js';
import { SEATS } from './models.js';
import { COATS, makeMotor } from './motors.js';

const KIND = { taxi: { make: () => makeMotor('taxi') }, hatch: { make: () => makeMotor('hatch', 0, true), coats: COATS.hatch }, saloon: { make: () => makeMotor('saloon', 0, true), coats: COATS.saloon }, jeep: { make: () => makeMotor('jeep', 0, true), coats: COATS.jeep }, bus: { make: () => makeMotor('bus', 0, true), coats: COATS.bus }, rickshaw: { make: () => makeAuto(0) }, van: { make: () => makeTempo(true, 0) } }, MOST = 18;
const m = new THREE.Matrix4(), w = new THREE.Matrix4(), n = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), c = new THREE.Color();
export class TrafficView {
  constructor(scene) { this.scene = scene; this.kinds = {}; }
  #kind(k) {
    if (this.kinds[k]) return this.kinds[k]; const K = KIND[k], v = K.make(), sets = new Map(), wheels = v.wheels.map((h) => h.position.clone()), roll = new Map(), add = (map, o, mat) => { if (!o.isMesh || o.geometry.type === 'PlaneGeometry') return; const g = o.geometry.clone().applyMatrix4(mat); if (!map.has(o.material)) map.set(o.material, []); map.get(o.material).push(g); }; v.root.updateMatrixWorld(true); v.body.traverse((o) => add(sets, o, o.matrixWorld)); const tyre = v.wheels[0].userData.tyre, inv = tyre.matrixWorld.clone().invert(); tyre.traverse((o) => add(roll, o, inv.clone().multiply(o.matrixWorld)));
    const make = (map, most, tint) => [...map].map(([mat, list]) => { const o = new THREE.InstancedMesh(mergeGeometries(list), mat, most); o.count = 0; o.frustumCulled = false; o.castShadow = !/glass/.test(mat.name); o.receiveShadow = o.castShadow; if (!o.castShadow) o.renderOrder = 3; if (tint && /paint/.test(mat.name)) { o.tint = true; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3); } this.scene.add(o); return o; }); return (this.kinds[k] = { body: make(sets, MOST, !!K.coats), wheels: make(roll, MOST * wheels.length, false), at: wheels, coats: K.coats?.map((h) => new THREE.Color(h)), front: v.wheels.map((h) => h.userData.front) });
  }
  update(traffic, eye, crowd) {
    for (const k of Object.values(this.kinds)) for (const o of [...k.body, ...k.wheels]) o.count = 0;
    for (const v of traffic.list) {
      const dx = v.pos.x - eye.x, dz = v.pos.z - eye.z, d = Math.hypot(dx, dz); if (d > 12 && dx * eye.fx + dz * eye.fz < -6) continue; const K = this.#kind(v.kind), i = K.body[0].count; if (i >= MOST) continue; m.compose(at.set(v.pos.x, v.pos.y + 0.012, v.pos.z), q.setFromEuler(e.set(v.dive, v.yaw, 0)), one); for (const o of K.body) { o.setMatrixAt(i, m); if (o.tint) o.setColorAt(i, K.coats[v.k % K.coats.length]); o.count++; }
      if (d < 70) K.at.forEach((p, j) => { w.compose(p, q.setFromEuler(e.set((p.x < 0 ? -1 : 1) * v.spin, (p.x < 0 ? Math.PI : 0) + (K.front[j] ? -v.steer : 0), 0)), one); n.multiplyMatrices(m, w); for (const o of K.wheels) { o.setMatrixAt(o.count, n); } for (const o of K.wheels) o.count++; });
      if (d < 48 && crowd && v.state !== 'left' && v.state !== 'wreck') { const S = SEATS[v.kind] ?? SEATS.saloon, base = SEATS.saloon; at.set(S.hip[0] - base.hip[0], S.hip[1] - base.hip[1], S.hip[2] - base.hip[2]).applyMatrix4(m); crowd.driver(v.who, at.x, at.y, at.z, v.yaw, v.tone, d); }
    }
    for (const k of Object.values(this.kinds)) for (const o of [...k.body, ...k.wheels]) { o.visible = o.count > 0; if (o.count) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } }
  }
}
