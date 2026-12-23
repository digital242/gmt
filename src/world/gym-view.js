// The room itself and what moves in it: the bar on the rack and the pair of dumbbells you pick up.
import * as THREE from 'three';
import { load } from '../player/people.js';
import { Sculpt, build } from '../vehicles/models.js';
import { BAR, GYM } from './gym-plan.js';
import { LIGHT } from './lamplight.js';

const STEEL = 0xa9adb0, IRON = 0x25272a, X = new THREE.Vector3(1, 0, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
const barbell = () => { const s = new Sculpt(); s.rod('chrome', [-1.02, 0, 0], [1.02, 0, 0], 0.014, STEEL, 12); for (const k of [-1, 1]) { s.rod('chrome', [k * 0.7, 0, 0], [k * 1.03, 0, 0], 0.024, STEEL, 14); for (const [x, r, w, c] of [[0.76, 0.215, 0.022, 0x8c1f14], [0.81, 0.215, 0.022, IRON], [0.855, 0.16, 0.016, IRON]]) { s.rod('dark', [k * (x - w), 0, 0], [k * (x + w), 0, 0], r, c, 30); s.rod('chrome', [k * (x - w - 0.002), 0, 0], [k * (x + w + 0.002), 0, 0], 0.05, STEEL, 18); } } return build(s); };
const dumbbell = () => { const s = new Sculpt(); s.rod('chrome', [-0.09, 0, 0], [0.09, 0, 0], 0.016, STEEL, 12); for (const k of [-1, 1]) { s.rod('dark', [k * 0.075, 0, 0], [k * 0.15, 0, 0], 0.068, IRON, 6 * 2); s.rod('chrome', [k * 0.149, 0, 0], [k * 0.153, 0, 0], 0.03, STEEL, 14); } return build(s); };
export class GymView {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.visible = false; scene.add(this.root); this.bar = barbell(); this.pair = [dumbbell(), dumbbell()]; this.root.add(this.bar, ...this.pair); this.rack(); this.asked = false;
  }
  rack() { this.bar.position.set(BAR.x, BAR.y, BAR.z); this.bar.quaternion.identity(); for (const d of this.pair) d.visible = false; }
  /** The room is fetched the first time you are anywhere near, and is only drawn when it could be seen. */
  update(era, p) {
    const d = Math.hypot(p.x - GYM.x + 6, p.z - GYM.z), on = !!era && d < 62 && p.y > -4; LIGHT.roomOn.value = era ? 1 : 0; this.root.visible = on;
    if (era && d < 110 && !this.asked) { this.asked = true; load('gym').then((g) => { g.position.set(GYM.x, GYM.y + 0.004, GYM.z); g.rotation.y = Math.PI; g.scale.setScalar(GYM.s); g.updateMatrixWorld(true); g.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = true; const m = o.material; if (m.name === 'WeightBar') o.visible = false; if (m.name === 'WallsMaterial') m.color.set(0xe9dcc2); if (m.name === 'Floor') m.color.setScalar(2.6); }); this.root.add(g); this.room = g; }).catch((e) => console.error('The gym could not be fetched.', e)); }
  }
  /** Put the weights where the hands are. */
  hold(kind, who) {
    const r = who.rig, y = who.root.rotation.y; who.root.updateMatrixWorld(true); X.set(Math.cos(y), 0, -Math.sin(y)); for (const d of this.pair) d.visible = kind === 'bench' || kind === 'curl';
    if (kind === 'squat' && r.bar) { this.bar.position.copy(r.bar).applyMatrix4(who.root.matrixWorld); this.bar.quaternion.setFromUnitVectors(a.set(1, 0, 0), X); }
    else if (this.pair[0].visible) ['L', 'R'].forEach((s, i) => { const d = this.pair[i]; r.world(`hand${s}`, b); r.world(`fingers${s}`, a); d.position.copy(b).lerp(a, 0.85); if (kind === 'curl') { r.world(`foreArm${s}`, a); a.subVectors(b, a).normalize(); d.position.addScaledVector(b.crossVectors(X, a).normalize(), kind === 'curl' ? -0.02 : 0); } d.quaternion.setFromUnitVectors(a.set(1, 0, 0), X); });
  }
}
