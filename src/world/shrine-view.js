// What stands in the places of prayer and was made in Blender: Lakshmi Mata and Ganesha Ji in the temples, with the lamps, the gifts and the lights round them, and
// the rugs and the book stands of the mosques. There is one of each: it is wherever you are, because no two temples can be seen at once.
import * as THREE from 'three';
import { fetchShape, shapeOf } from '../vehicles/bikes.js';
import { MOSQUE } from '../player/prayers.js';
import { cityAt } from './atlas.js';
import { lamplit } from './lamplight.js';
import { SITES } from './sites.js';

const FAR = 130, NEAR = 24, BIG = 1.24, G = 0.14;
/** Where each thing is, in the frame of the temple: x, y above its floor, z, how big. */
export const ALTAR = { arch: [0, 0.98, -15.66, 1], lakshmi: [-0.86, 1, -14.92, BIG], ganesha: [0.86, 1, -14.96, BIG], mouse: [1.62, 1, -14.35, 1.2, -0.5], offer: [0, 0, -13.55, 1], lamp: [0, 0, -11.75, 1], lights: [0, 4.98, -13.3, 1] };
/** The height of a place's own ground. */
export const footing = (q, ground) => { if (cityAt(q.x, q.z) >= 1) return 0; let hi = -1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const u = (i * q.w) / 4, v = (j * q.d) / 4; hi = Math.max(hi, ground(q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c)); } return hi - G; };
export class ShrineView {
  constructor(scene, ground) { this.scene = scene; this.ground = ground; this.temple = null; this.mosque = null; this.t = 0; this.at = null; }
  #make() {
    const S = shapeOf('shrine'), std = (o) => lamplit(new THREE.MeshStandardMaterial({ vertexColors: true, ...o })), M = { paint: std({ roughness: 0.34, envMapIntensity: 0.5 }), gem: std({ roughness: 0.16, envMapIntensity: 0.8 }), gold: std({ roughness: 0.3, metalness: 0.82, envMapIntensity: 1.15 }), steel: std({ roughness: 0.28, metalness: 0.8 }), cloth: std({ roughness: 0.95 }), wood: std({ roughness: 0.6 }), led: new THREE.MeshBasicMaterial({ vertexColors: true }) }; for (const [k, m] of Object.entries(M)) m.name = `shrine ${k}`; this.M = M; M.led.color.setScalar(1.6);
    this.temple = new THREE.Group(); this.near = []; this.far = []; for (const [n, [x, y, z, k, yaw = 0]] of Object.entries(ALTAR)) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); g.rotation.y = yaw; for (const [L, list] of [['', this.near], ['_lo', this.far]]) for (const [mat, geo] of S[`${n}-body${L}`] ?? []) { const o = new THREE.Mesh(geo, M[mat]); o.castShadow = mat !== 'led' && L === '_lo'; o.receiveShadow = mat !== 'led'; o.name = `${n} ${mat}`; g.add(o); list.push(o); } this.temple.add(g); }
    this.mosque = new THREE.Group(); const spots = { mat: MOSQUE.filter((q) => !['book', 'stand'].includes(q[2])).map(([x, z]) => [x, z - 0.34, Math.PI]), stand: MOSQUE.filter((q) => q[2] === 'book').map(([x, z]) => [x, z - 0.72, Math.PI]) }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    for (const [n, L] of Object.entries(spots)) for (const [mat, geo] of S[`${n}-body`] ?? []) { const o = new THREE.InstancedMesh(geo, M[mat], L.length); L.forEach(([x, z, yaw], i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.045, z), q.setFromAxisAngle(up, yaw), one))); o.receiveShadow = true; o.castShadow = n === 'stand'; o.name = `${n} ${mat}`; this.mosque.add(o); }
    this.temple.visible = this.mosque.visible = false; this.scene.add(this.temple, this.mosque);
  }
  /** e: where the eye is. on: the grown-up world, above the ground. */
  update(dt, e, on) {
    this.t += dt; let best = null, d = FAR; if (on) for (const q of SITES) if (q.kind === 'temple' || q.kind === 'mosque') { const n = Math.hypot(q.x - e.x, q.z - e.z); if (n < d) { d = n; best = q; } } if (!best) { if (this.temple) this.temple.visible = this.mosque.visible = false; this.at = null; return; }
    if (!this.temple) { if (!this.coming) this.coming = fetchShape('shrine').then(() => this.#make()).catch(() => { this.coming = null; }); return; }
    const T = best.kind === 'temple', g = T ? this.temple : this.mosque; if (this.at !== best) { this.at = best; g.position.set(best.x, footing(best, this.ground) + (T ? 1.1 : 0.62), best.z); g.rotation.y = best.yaw; } this.temple.visible = T; this.mosque.visible = !T; if (!T) return;
    const close = Math.hypot(e.x - (best.x - 14 * best.s), e.z - (best.z - 14 * best.c)) < NEAR; for (const o of this.near) o.visible = close; for (const o of this.far) { o.visible = !close || o.castShadow; o.material = close ? (this.none ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })) : this.M[o.name.split(' ')[1]]; } this.M.led.color.setScalar(1.5 + 0.12 * Math.sin(this.t * 9) + 0.1 * Math.sin(this.t * 14.3));
  }
}
