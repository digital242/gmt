// A helmet: a shell, a visor and a strap, sitting on the bone of the head. Whoever owns one puts it on before a wheel turns.
import * as THREE from 'three';
import { Sculpt, build } from '../vehicles/models.js';

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), COAT = { plain: [0xf2efe6, 0xb0281e, 0x1a1c20], night: [0x101114, 0xd9a441, 0x141416], tiger: [0xe0701c, 0x141210, 0x101012] };
/** The middle of the head is at 0, 0, 0 and the face looks along +z. */
export function makeHelmet(style = 'plain') {
  const [coat, line, glass] = COAT[style] ?? COAT.plain, b = new Sculpt(), R = [0.128, 0.142, 0.152], at = (a, e, k = 1) => { const jaw = e < 0 ? 1 - 0.18 * e * e : 1, chin = Math.max(0, Math.cos(a)) * Math.max(0, -e) * 0.028; return [Math.sin(a) * Math.cos(e) ** 0.86 * R[0] * k * jaw, Math.sin(e) * R[1] * k, Math.cos(a) * Math.cos(e) ** 0.86 * R[2] * k + chin]; };
  const open = (a, e) => Math.abs(a) < 1.12 && e > -0.32 && e < 0.42, N = style === 'tiger' ? 104 : 44, M = style === 'tiger' ? 58 : 26, E0 = -0.94, E1 = Math.PI / 2 - 0.001, V = (i, j) => [-Math.PI + (i / N) * Math.PI * 2, E0 + (j / M) * (E1 - E0)], stripe = (a, e) => (style === 'plain' ? Math.abs(a) > 0.0 && Math.abs(Math.sin(a) * Math.cos(e)) < 0.13 && e > 0.42 : style === 'night' ? Math.abs(e + 0.42) < 0.05 || (Math.abs(Math.abs(Math.sin(a) * Math.cos(e)) - 0.2) < 0.035 && e > 0.42) : Math.sin(Math.abs(a) * 7.4 + e * 3.4 + Math.sin(e * 5) * 0.7) > 0.52 && Math.abs(a) > 0.32);
  // The shell in little panels, so that the opening and the paint follow the same grid.
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const [a0, e0] = V(i, j), [a1, e1] = V(i + 1, j + 1), am = (a0 + a1) / 2, em = (e0 + e1) / 2; if (open(am, em)) continue; const n = [Math.sin(am) * Math.cos(em), Math.sin(em), Math.cos(am) * Math.cos(em)]; b.poly('paint', [at(a0, e0), at(a1, e0), at(a1, e1), at(a0, e1)], n, stripe(am, em) ? line : coat); }
  b.grid('dark', range(-Math.PI, Math.PI, 30).map((a) => [E0, E0 + 0.12].map((e, k) => at(a, e, k ? 0.86 : 1.0))), 0x1a1a1c, true); b.tube('dark', range(-Math.PI, Math.PI, 30).map((a) => at(a, E0, 1.0)), 0.006, 0x1a1a1c, 6);
  b.grid('visor', range(-1.2, 1.2, 22).map((a) => range(-0.36, 0.46, 8).map((e) => at(a, e, 1.012))), glass, false); for (const s of [1, -1]) { const q = at(s * 1.26, 0.06, 1.02); b.rod('dark', q, [q[0] + s * 0.008, q[1], q[2]], 0.02, style === 'night' ? line : 0x2a2a2c, 14); }
  if (style === 'tiger') for (const s of [1, -1]) { const q = at(s * 0.62, 0.92, 1.0); b.pad('paint', [q[0], q[1] + 0.014, q[2] - 0.01], [0.022, 0.026, 0.013], coat); }
  const g = new THREE.Group(); g.add(build(b)); g.name = 'helmet'; return g;
}
/** On his head, or off it. The curls go inside while it is on. */
export class Helmets {
  constructor() { this.made = new Map(); }
  wear(person, style) {
    let q = this.made.get(person); if (!style) { if (q?.on) { q.on = false; q.root.visible = false; person.helmet = false; for (const o of q.hair) o.visible = !person.hooded && !person.covered; } return; }
    if (!q) { const head = person.rig.bone.head, hair = []; let top = -Infinity, box = new THREE.Box3(); person.root.updateMatrixWorld(true); person.root.traverse((o) => { if (o.isMesh && /hair|curl|braid|bun/i.test(o.material.name)) hair.push(o); }); void top; void box; const k = person.rig.k; q = { on: false, hair, root: new THREE.Group(), style: null, k }; q.root.position.set(0, 0.093 * k, 0.012 * k); q.root.scale.setScalar(1.02 * k); head.add(q.root); this.made.set(person, q); }
    if (q.style !== style) { q.root.clear(); q.root.add(makeHelmet(style)); q.style = style; } if (!q.on) { q.on = true; q.root.visible = true; person.helmet = true; for (const o of q.hair) o.visible = false; }
  }
}
