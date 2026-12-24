// Everything that shoots, as it is seen: on the walls of the shops, in his hands, across his back, in the owner's arms, and the flash,
// the streak and the firework that come out of it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeArm } from '../combat/arms-look.js';
import { HOOKS, SHOPS, armOf } from './arms-plan.js';
import { groundHeight } from './layout.js';

const a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new THREE.Vector3(0, 1, 0);
export class ArmsView {
  constructor(scene) {
    this.scene = scene; this.hands = new Map(); this.shown = null; this.walls = new Map(); this.tips = {}; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.35, 'rgba(255,190,80,.85)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); this.spark.visible = false; scene.add(this.spark); this.t = 0;
    this.lines = Array.from({ length: 8 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); o.visible = false; o.frustumCulled = false; scene.add(o); return { o, t: 9 }; }); this.n = 0;
  }
  #get(id, who) { const k = `${who} ${id}`; if (!this.hands.has(k)) { const o = makeArm(id); o.rotation.order = 'YXZ'; o.visible = false; this.scene.add(o); this.hands.set(k, o); } return this.hands.get(k); }
  /** In his hands when he means it, across his back when he does not, and a pistol in his pocket. */
  carry(who, arm, aims, yaw, pitch) {
    const id = arm?.id ?? null; if (this.shown && this.shown !== id) this.#get(this.shown, 'me').visible = false; this.shown = id; if (!id) return; const o = this.#get(id, 'me'), r = who.rig; o.visible = who.root.visible && (!!aims || !!arm.long); if (!o.visible) return; who.root.updateMatrixWorld(true);
    if (aims) this.#grip(o, r, aims, yaw, aims === 'port' ? 0 : pitch); else { r.world('chest', a); o.position.set(a.x - Math.sin(yaw) * 0.3 + Math.cos(yaw) * 0.06, a.y - 0.12, a.z - Math.cos(yaw) * 0.3 - Math.sin(yaw) * 0.06); o.rotation.set(-1.25, yaw + Math.PI / 2 - 0.5, 0); } o.updateMatrixWorld(true);
  }
  #grip(o, r, pose, yaw, pitch) { r.world('handR', a); if (pose === 'port') { r.world('handL', b); b.sub(a).normalize(); o.position.copy(a); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b); o.quaternion.copy(q); } else { o.position.copy(a).addScaledVector(UP, -0.012); o.rotation.set(-pitch, yaw, 0); } }
  /** The one the owner of a shop never puts down. */
  held(who, id = 'donali', pose = 'port', yaw = 0) { const o = this.#get(id, 'owner'); o.visible = !!who && pose !== 'out'; if (!o.visible) return; who.root.updateMatrixWorld(true); this.#grip(o, who.rig, pose, yaw, 0); o.updateMatrixWorld(true); }
  /** Where the shot leaves it. */
  tip(hero, yaw, arm) { const o = this.#get(arm.id, 'me'); if (o.visible && o.tip) return o.localToWorld(o.tip.clone()); return new THREE.Vector3(hero.pos.x + Math.sin(yaw) * 0.7, hero.pos.y + 1.45, hero.pos.z + Math.cos(yaw) * 0.7); }
  flash(p, arm) { if (arm.quiet) return; this.spark.position.copy(p); this.spark.scale.setScalar(0.28 + Math.min(0.5, (arm.dmg * (arm.pellets ?? 1)) * 0.005)); this.spark.material.rotation = Math.random() * 6.28; this.spark.visible = true; this.t = 0.05; }
  tracer(from, to, arm) { const L = this.lines[this.n++ % 8], o = L.o; a.copy(from); b.set(to.x, to.y, to.z); const d = a.distanceTo(b); if (d < 1.5) return; o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); o.scale.set(arm.quiet ? 0.7 : 1, d, arm.quiet ? 0.7 : 1); o.visible = true; L.t = 0; }
  rocket() { let o = this.fire?.find((r) => !r.visible); if (!o) { o = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8302a, emissive: 0xff8a30, emissiveIntensity: 0.8 })); this.scene.add(o); (this.fire ??= []).push(o); } return o; }
  /** All twenty of them on the boards of one shop, melted together so that they cost next to nothing. */
  #hang(s) {
    const heaps = new Map(), Q = s.q, y0 = groundHeight(Q.x, Q.z) - 0.14, base = new THREE.Matrix4().makeRotationY(Q.yaw).setPosition(Q.x, Math.max(0, y0), Q.z), g = new THREE.Group(); for (const h of HOOKS) { const o = makeArm(h.id), melee = armOf(h.id).type === 'melee'; m.compose(new THREE.Vector3(h.x, h.y + (melee ? -0.1 : 0), h.z + (melee ? 0 : -0.3)), q.setFromEuler(melee ? e.set(0, h.s * Math.PI / 2, h.id === 'knuckles' ? 0 : 0.5) : e.set(-0.08, 0, 0)), new THREE.Vector3(1.55, 1.55, 1.55)).premultiply(base); o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const k = c.geometry.clone().applyMatrix4(c.matrixWorld).applyMatrix4(m); if (!heaps.has(c.material)) heaps.set(c.material, []); heaps.get(c.material).push(k); }); }
    for (const [mat, list] of heaps) { const o = new THREE.Mesh(mergeGeometries(list), mat); o.receiveShadow = true; g.add(o); } g.userData.still = true; this.scene.add(g); return g;
  }
  update(dt, p) { if (this.t > 0 && (this.t -= dt) <= 0) this.spark.visible = false; for (const L of this.lines) if (L.o.visible) { L.t += dt; L.o.material.opacity = 0.8 * (1 - L.t / 0.09); if (L.t > 0.09) L.o.visible = false; } for (const s of SHOPS) { const d = Math.hypot(s.q.x - p.x, s.q.z - p.z); if (d < 42 && !this.walls.has(s.id)) this.walls.set(s.id, this.#hang(s)); const g = this.walls.get(s.id); if (g) g.visible = d < 46; } }
}
