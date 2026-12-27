// The mannequins of the clothes shop: twenty of them, each in one thing that is for sale. Fetched when somebody comes near, and
// set down as plain shapes that share what they are made of, so that all of them together cost about as much to draw as two people.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attach, person } from '../player/people.js';
import { GEAR, SHOPS } from './wardrobe-plan.js';

const v = new THREE.Vector3();
export class StandsView {
  constructor(scene, shop = SHOPS[0]) { this.shop = shop; this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root); this.made = null; this.count = 0; }
  /** One mannequin, dressed, standing, and turned to stone. */
  async #one(q, heaps) {
    const gear = GEAR.includes(q), p = await person(gear ? 'stand_plain' : `stand_${q.id}`), body = p.root.children[0]; attach(body, (await person('stand_head')).root.children[0]); if (gear) attach(body, (await person(`stand_gear_${q.id}`)).root.children[0]);
    for (let i = 0; i < 3; i++) p.rig.update({ dt: 0.016, mode: 'stand', speed: 0, look: 0 }); p.root.position.set(q.x, q.y + 0.16, q.z); p.root.rotation.y = q.yaw + (this.shop.id === 'libaas' ? (q.yaw ? 0.35 : -0.35) : q.x < this.shop.room.seller.x ? -0.22 : 0.22); p.root.updateMatrixWorld(true); const list = []; p.root.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); list.push(o); } });
    for (const o of list) {
      const src = o.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); pos.set([v.x, v.y, v.z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); { const c = src.attributes.color, a = new Float32Array(n * 4).fill(1); if (c) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = c.getComponent(i, k); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); } { const u = src.attributes.uv, a = new Float32Array(n * 2); if (u) for (let i = 0; i < n; i++) a.set([u.getX(i), u.getY(i)], i * 2); g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); } g.setIndex([...src.index.array]); g.computeVertexNormals();
      const m = o.material, key = `${m.name} ${m.map?.name || m.map?.source?.uuid || ''} ${m.roughness} ${m.metalness}`; if (!heaps.has(key)) heaps.set(key, { m, list: [] }); heaps.get(key).list.push(g);
    } this.count++;
  }
  async #make() { const heaps = new Map(); for (const q of this.shop.items) await this.#one(q, heaps); for (const { m, list } of heaps.values()) { const o = new THREE.Mesh(mergeGeometries(list), m); o.matrixAutoUpdate = false; this.root.add(o); for (const g of list) g.dispose(); await new Promise((r) => setTimeout(r)); } this.ready = true; }
  update(p) { const c = this.shop.room, d = Math.hypot(Math.max(c.x0 - p.x, 0, p.x - c.x1), Math.max(c.z0 - p.z, 0, p.z - c.z1)); if (d < 70 && !this.made) this.made = this.#make().catch((e) => console.error('The mannequins could not be fetched.', e)); this.root.visible = d < 34 && p.y < 9; }
}
