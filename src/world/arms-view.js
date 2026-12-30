// Everything that shoots, as it is seen: on the walls of the shops, in his hands, across his back, in the owner's arms, and the flash,
// the streak and the firework that come out of it.
import * as THREE from 'three';
import { basePart } from '../vehicles/tank.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { armsHere, makeArm } from '../combat/arms-look.js';
import { HOOKS, SHOPS, armOf, boxPrice } from './arms-plan.js';
import { groundHeight } from './layout.js';

const a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new THREE.Vector3(0, 1, 0);
const CARD = { w: 7.5, h: 2.34375, y: 1.95, z: 1.4 };
export class ArmsView {
  constructor(scene) {
    this.scene = scene; this.hands = new Map(); this.shown = null; this.walls = new Map(); this.tips = {}; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.35, 'rgba(255,190,80,.85)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); this.spark.visible = false; scene.add(this.spark); this.t = 0;
    this.lines = Array.from({ length: 16 }, () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); o.visible = false; o.frustumCulled = false; scene.add(o); return { o, t: 9 }; }); this.n = 0;
  }
  grip = (...q) => this.#grip(...q);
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
  tracer(from, to, arm) { const L = this.lines[this.n++ % 16], o = L.o; o.material.color.setHex(arm.beam ?? 0xffe0a0); L.slow = arm.beam ? 5 : 1; a.copy(from); b.set(to.x, to.y, to.z); const d = a.distanceTo(b); if (d < 1.5) return; o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); { const w = arm.beam ? 5 : arm.quiet ? 0.7 : 1; o.scale.set(w, d, w); }; o.visible = true; L.t = 0; }
  /** A big one, from under a wing. */
  missile() { let o = this.birds?.find((r) => !r.visible); if (!o) { o = basePart(new THREE.Group(), 'missile-body'); o.scale.setScalar(1.25); this.scene.add(o); (this.birds ??= []).push(o); } return o; }
  rocket() { let o = this.fire?.find((r) => !r.visible); if (!o) { o = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd8302a, emissive: 0xff8a30, emissiveIntensity: 0.8 })); this.scene.add(o); (this.fire ??= []).push(o); } return o; }
  /** All twenty of them on the boards of one shop, melted together so that they cost next to nothing. */
  #hang(s) {
    const heaps = new Map(), Q = s.q, y0 = groundHeight(Q.x, Q.z) - 0.14, base = new THREE.Matrix4().makeRotationY(Q.yaw).setPosition(Q.x, Math.max(0, y0), Q.z), g = new THREE.Group(); for (const h of HOOKS) { const o = makeArm(h.id, true), melee = armOf(h.id).type === 'melee'; m.compose(new THREE.Vector3(h.x, h.y + (melee ? -0.1 : 0), h.z + (melee ? 0 : -0.3)), q.setFromEuler(melee ? e.set(0, h.s * Math.PI / 2, h.id === 'knuckles' ? 0 : 0.5) : e.set(-0.08, 0, 0)), new THREE.Vector3(1.55, 1.55, 1.55)).premultiply(base); o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const k = c.geometry.clone().applyMatrix4(c.matrixWorld).applyMatrix4(m); if (!heaps.has(c.material)) heaps.set(c.material, []); heaps.get(c.material).push(k); }); }
    for (const [mat, list] of heaps) { const o = new THREE.Mesh(mergeGeometries(list), mat); o.receiveShadow = true; g.add(o); } g.userData.still = true; this.scene.add(g); const cards = new THREE.Group(); cards.applyMatrix4(base); this.scene.add(cards);
    cards.sides = [-1, 1].map((k) => { const c = document.createElement('canvas'); c.width = 2048; c.height = 640; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const o = new THREE.Mesh(new THREE.PlaneGeometry(CARD.w, CARD.h), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.05, toneMapped: false })); o.position.set(k * 5.8, CARD.y, CARD.z); o.rotation.y = -k * Math.PI / 2; cards.add(o); return { k, c, map }; }); g.cards = cards; return g;
  }
  /** A card under every piece: what it is, what it costs, or that it is his. */
  #price(g, own, pick) {
    for (const { k, c, map } of g.cards.sides) { const x = c.getContext('2d'), S = c.width / CARD.w; x.clearRect(0, 0, c.width, c.height); for (const h of HOOKS) { if (h.s !== k) continue; const a = armOf(h.id), mine = own.has(h.id), on = pick === h.id, u = (k > 0 ? h.z - CARD.z : CARD.z - h.z) * S + c.width / 2, v = (CARD.y - (h.y - 0.4)) * S + c.height / 2, w = 1.38 * S, t = 0.36 * S; x.fillStyle = on ? '#ffd070' : '#17120c'; x.fillRect(u - w / 2, v - t / 2, w, t); x.strokeStyle = '#ffd070'; x.lineWidth = on ? 9 : 4; x.strokeRect(u - w / 2 + 4, v - t / 2 + 4, w - 8, t - 8); x.textAlign = 'center'; x.textBaseline = 'middle'; const say = (text, dy, size, hex) => { let n = size; do { x.font = `700 ${n}px Inter`; n -= 2; } while (x.measureText(text).width > w - 28); x.fillStyle = hex; x.fillText(text, u, v + dy); }; say(a.name, -t * 0.2, 40, on ? '#17120c' : '#f6ead0'); say(mine ? (a.type === 'melee' ? 'Yours' : `Yours. Box Rs ${boxPrice(a).toLocaleString('en-IN')}`) : `Rs ${a.price.toLocaleString('en-IN')}`, t * 0.2, 46, on ? '#7a1410' : mine ? '#8fd0a0' : '#ffd070'); } map.needsUpdate = true; }
  }
  /** pick: the piece he is looking at. own: what is his already. */
  prices(p, own, pick = null) { for (const s of SHOPS) { const g = this.walls.get(s.id); if (!g?.visible) continue; const key = `${pick} ${[...own.keys()].join()}`; if (g.key !== key) { g.key = key; this.#price(g, own, pick); } } }
  update(dt, p) { if (this.t > 0 && (this.t -= dt) <= 0) this.spark.visible = false; for (const L of this.lines) if (L.o.visible) { L.t += dt / (L.slow ?? 1); L.o.material.opacity = 0.8 * (1 - L.t / 0.09); if (L.t > 0.09) L.o.visible = false; } for (const s of SHOPS) { const d = Math.hypot(s.q.x - p.x, s.q.z - p.z); if (d < 42 && armsHere() && !this.walls.has(s.id)) this.walls.set(s.id, this.#hang(s)); const g = this.walls.get(s.id); if (g) g.visible = g.cards.visible = d < 46; } }
}
