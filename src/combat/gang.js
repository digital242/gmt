// How Bhairav's men look: a few bodies shared by whoever is near, their sticks, and the red trunks they guard.
import * as THREE from 'three';
import { animate } from '../player/animate.js';
import { person } from '../player/people.js';
import { Sculpt, build, lettering, place } from '../vehicles/models.js';
import { groundHeight } from '../world/layout.js';
import { makeGear } from './gear.js';
import { WEAPONS } from './weapons.js';

const UP = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(), GRIP = { bat: 0.05, rod: 0.06, hammer: 0.08 };
export class Gang {
  constructor(scene, crew, col) {
    this.scene = scene; this.crew = crew; this.col = col; this.pool = []; this.worn = new Map(); this.racks = new Map(); this.books = null;
  }
  /** The trunks carry lettering, so they are made once the typeface is there. */
  furnish() { this.books = this.crew.posts.map((p) => this.#trunk(p)); }
  async summon() { for (const n of ['rane_a', 'rane_a', 'rane_b', 'rane_a']) { const p = await person(n); p.model = n; p.root.visible = false; this.scene.add(p.root); this.pool.push(p); } }
  /** The black suits, fetched when somebody first needs them. */
  suits() { this.dressed ??= Promise.all(['suit_a', 'suit_a', 'suit_b', 'suit_a', 'suit_a', 'suit_a', 'suit_b'].map(async (n) => { const p = await person(n); p.model = n; p.root.visible = false; this.scene.add(p.root); this.pool.push(p); })).catch((e) => console.error('The guards could not be fetched.', e)); return this.dressed; }
  /** And the masks of the palace. */
  masks() { this.masked ??= Promise.all(['keeper', 'keeper', 'keeper', 'warden'].map(async (n) => { const p = await person(n); p.model = n; p.root.visible = false; this.scene.add(p.root); this.pool.push(p); })).catch((e) => console.error('The masks could not be fetched.', e)); return this.masked; }
  /** Two officers, for whoever strikes one. */
  cops() { this.drilled ??= Promise.all(['cop', 'cop'].map(async (n) => { const p = await person(n); p.model = n; p.root.visible = false; this.scene.add(p.root); this.pool.push(p); })).catch((e) => console.error('The police could not be fetched.', e)); return this.drilled; }
  /** Somebody who is only ever himself. */
  hire(p, model) { p.model = model; this.pool.push(p); }
  #trunk(p) {
    const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0x9e1f18, roughness: 0.55 }), brass = new THREE.MeshStandardMaterial({ color: 0xc99b46, roughness: 0.35, metalness: 0.85 }), box = (w, h, l, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    box(0.8, 0.44, 0.56, red, 0, 0.26, 0); box(0.84, 0.12, 0.6, red, 0, 0.54, 0); for (const x of [-0.3, 0.3]) box(0.05, 0.6, 0.62, brass, x, 0.3, 0); box(0.12, 0.12, 0.02, brass, 0, 0.45, 0.31); g.add(place(lettering('BHAIRAV', 0.42, 0.16, '#f0c86a'), 0, 0.24, 0.284));
    const book = new THREE.Group(); const cover = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.46), new THREE.MeshStandardMaterial({ color: 0x3a1512, roughness: 0.7 })), leaves = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.045, 0.43), new THREE.MeshStandardMaterial({ color: 0xeedcb0, roughness: 0.95 })); leaves.position.y = 0.04; cover.castShadow = true; book.add(cover, leaves); book.position.set(0, 0.63, 0); book.rotation.y = 1.4; g.add(book);
    const [x, z, yaw] = p.book; g.position.set(x, groundHeight(x, z), z); g.rotation.y = yaw; g.visible = false; g.userData.book = book; this.scene.add(g); return g;
  }
  /** Every weapon now in the picture. */
  get sticks() { return [...this.racks.values()].flatMap((r) => r.list); }
  #deal(kind) { let r = this.racks.get(kind); if (!r) this.racks.set(kind, (r = { list: [], used: 0 })); let s = r.list[r.used]; if (!s) { s = makeGear(kind); this.scene.add(s); r.list.push(s); } r.used++; s.visible = true; return s; }
  /** Where it belongs on this body: in the hands when it matters, across the back or down by the leg when it does not. */
  arm(who, mode, kind = 'lathi', point = false) {
    const s = this.#deal(kind), r = who.rig, w = WEAPONS[kind], y = who.root.rotation.y; who.root.updateMatrixWorld(true);
    if (kind === 'cane' && mode !== 'fight') { r.world('handR', b); const L = w.long, k = Math.min(1, (b.y - who.root.position.y) / (L * 0.94)), out = Math.sqrt(Math.max(0, 1 - k * k)); d.set(Math.sin(y) * -out, k, Math.cos(y) * -out).normalize(); s.position.copy(b).addScaledVector(d, -L * 0.94); s.quaternion.setFromUnitVectors(UP, d); return; } // walked with, not carried
    if (point) { r.world('handR', b); d.set(Math.sin(y), 0.04, Math.cos(y)).normalize(); s.position.copy(b).addScaledVector(d, -0.08); s.quaternion.setFromUnitVectors(UP, d); return; }
    if (w.hands === 1) { // along the fist, tipped forward: a hand holds it square to the forearm
      r.world('foreArmR', a); r.world('handR', b); d.subVectors(b, a).normalize(); if (mode === 'fight') e.set(Math.sin(y) * 0.25, 1, Math.cos(y) * 0.25); else e.set(Math.sin(y), 0.1, Math.cos(y)); e.addScaledVector(d, -e.dot(d)).normalize().addScaledVector(d, mode === 'fight' ? 0.55 : 0.2).normalize(); s.position.copy(b).addScaledVector(d, 0.07).addScaledVector(e, -0.08); s.quaternion.setFromUnitVectors(UP, e); return;
    }
    if (mode === 'fight') { r.world('handL', a); r.world('handR', b); d.subVectors(b, a); if (d.lengthSq() < 0.004) d.set(0, 1, 0); d.normalize(); s.position.copy(a).addScaledVector(d, -(kind === 'lathi' ? 0.21 : GRIP[kind])); s.quaternion.setFromUnitVectors(UP, d); }
    else { r.world('chest', a); d.set(Math.cos(y) * 0.62, 0.78, -Math.sin(y) * 0.62).normalize(); s.position.set(a.x - Math.sin(y) * 0.2, a.y + 0.04, a.z - Math.cos(y) * 0.2).addScaledVector(d, -w.long / 2); s.quaternion.setFromUnitVectors(UP, d); }
  }
  update(dt, from, lens) {
    const { crew } = this, on = crew.on; crew.posts.forEach((p, i) => { const g = this.books[i]; g.visible = on && Math.hypot(p.x - from.x, p.z - from.z) < 140; g.userData.book.visible = !p.torn; });
    for (const [m, p] of this.worn) if (m.away || !crew.men.includes(m)) { p.root.visible = false; p.view = undefined; this.worn.delete(m); this.pool.push(p); }
    for (const m of crew.men) {
      if (m.away) continue; let p = this.worn.get(m); if (!p) { const i = this.pool.findIndex((q) => q.model === m.spec.model); if (i < 0) continue; p = this.pool.splice(i, 1)[0]; this.worn.set(m, p); p.root.visible = true; }
      const mode = animate(dt, p, m.ctrl, m.f, this.col, { ready: m.mind === 'fight' }); p.root.visible = Math.hypot(m.pos.x - from.x, m.pos.z - from.z) < 95 && (!lens || Math.hypot(m.pos.x - lens.x, m.pos.z - lens.z) > 0.75 || Math.abs(lens.y - m.pos.y - 1) > 1.2); if (m.f.armed > 0 && p.root.visible) this.arm(p, mode, m.f.weapon, m.f.state === 'attack' && m.f.moveName === 'thrust' && m.f.phase > 0.38 && m.f.phase < 0.8); // nobody blocks the lens
    }
    for (const q of crew.drops) { const s = this.#deal(q.kind), l = WEAPONS[q.kind].long / 2; s.position.set(q.x - Math.sin(q.yaw) * l, q.y + 0.03, q.z - Math.cos(q.yaw) * l); s.quaternion.setFromUnitVectors(UP, d.set(Math.sin(q.yaw), 0, Math.cos(q.yaw))); }
  }
  /** Sticks are dealt out afresh each step, to whoever holds one: begin, then arm and update in any order, then done. */
  begin() { for (const r of this.racks.values()) r.used = 0; }
  done() { for (const r of this.racks.values()) for (let i = r.used; i < r.list.length; i++) r.list[i].visible = false; }
}
