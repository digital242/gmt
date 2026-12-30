// A door for every car. The cars are made in one piece, so the first time one is opened its door is cut out of the body along straight lines: what lies inside
// the cut moves with the hinge, the rest stays. Shut, it looks exactly as it did before.
import * as THREE from 'three';
import { SEATS } from './models.js';

/** Cut a list of triangles by a plane. V: rows of numbers, three to a triangle, the place first. f: which side a point is on. */
export function cleave(V, f) { const a = [], b = []; for (let i = 0; i < V.length; i += 3) { const T = [V[i], V[i + 1], V[i + 2]], d = T.map(f), n = d.filter((v) => v > 0).length; if (n === 3) { a.push(...T); continue; } if (!n) { b.push(...T); continue; } const k = d.findIndex((v) => (n === 1 ? v > 0 : v <= 0)), P = T[k], Q = T[(k + 1) % 3], R = T[(k + 2) % 3], mix = (A, B, da, db) => { const t = da / (da - db); return A.map((v, j) => v + (B[j] - v) * t); }, q = mix(P, Q, d[k], d[(k + 1) % 3]), r = mix(P, R, d[k], d[(k + 2) % 3]), [one, two] = n === 1 ? [a, b] : [b, a]; one.push(P, q, r); two.push(q, Q, R, q, R, r); } return [a, b]; }
const M = new THREE.Matrix4(), I = new THREE.Matrix4(), P = new THREE.Vector3();
/** Which side the driver sits on: +1 is his left. */
export const sideOf = (v) => Math.sign(SEATS[v.kind]?.hip[0] || -1);
/** Where the door is, seen from the middle of the car. */
export function frame(v) { const S = SEATS[v.kind], z = S?.hip[2] ?? 0; return { side: sideOf(v), z0: z - 0.4, z1: z + 0.78, y0: v.spec.low * 0.72 + 0.04, y1: v.spec.high - 0.1 }; }
/** The door itself, made when it is first asked for. Returns null for what has none. */
export function doorOf(v) {
  const m = v.model; if (!m?.ready || v.spec.wheels === 2 || v.spec.alive || v.spec.boat || v.spec.air || v.spec.tank || v.spec.cargo || !SEATS[v.kind] || ['rickshaw', 'tractor', 'bus'].includes(v.kind)) return null; if (m.door !== undefined) return m.door;
  const F = frame(v), hinge = new THREE.Group(), s = F.side, found = []; m.body.updateMatrixWorld(true); I.copy(m.body.matrixWorld).invert(); let wide = 0; m.body.traverse((o) => { if (o.isMesh && o.visible && o.geometry.type !== 'PlaneGeometry' && !o.userData.door && o.geometry.attributes.position.count > 2) found.push(o); });
  for (const o of found) { o.geometry.computeBoundingBox(); M.multiplyMatrices(I, o.matrixWorld); const b = o.geometry.boundingBox.clone().applyMatrix4(M); wide = Math.max(wide, s > 0 ? b.max.x : -b.min.x); } wide = Math.min(wide, v.spec.discs[1][1] + 0.12); hinge.position.set(s * (wide - 0.05), 0, F.z1); let any = false;
  for (const o of found) {
    const g = o.geometry, names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n]), at = names.indexOf('position'), n = g.index?.count ?? A[at].count, V = []; M.multiplyMatrices(I, o.matrixWorld); const b = g.boundingBox.clone().applyMatrix4(M); if ((s > 0 ? b.max.x : -b.min.x) < wide * 0.7 || b.max.z < F.z0 || b.min.z > F.z1) continue;
    for (let i = 0; i < n; i++) { const j = g.index ? g.index.getX(i) : i, r = []; P.fromBufferAttribute(A[at], j).applyMatrix4(M); r.push(P.x, P.y, P.z); A.forEach((a) => { for (let k = 0; k < a.itemSize; k++) r.push(a.getComponent(j, k)); }); V.push(r); }
    let [box, rest] = [V, []]; for (const f of [(p) => p[0] * s - wide * 0.66, (p) => p[2] - F.z0, (p) => F.z1 - p[2], (p) => p[1] - F.y0, (p) => F.y1 - p[1]]) { const [a, c] = cleave(box, f); box = a; rest.push(...c); } if (!box.length) continue;
    const make = (L) => { const q = new THREE.BufferGeometry(); let c = 3; names.forEach((name, i) => { const k = A[i].itemSize, F32 = new Float32Array(L.length * k); L.forEach((r, u) => { for (let e = 0; e < k; e++) F32[u * k + e] = r[c + e]; }); c += k; q.setAttribute(name, new THREE.BufferAttribute(F32, k)); }); return q; }; const part = new THREE.Mesh(make(box), o.material); part.matrixAutoUpdate = false; part.matrix.copy(new THREE.Matrix4().makeTranslation(-hinge.position.x, 0, -hinge.position.z)).multiply(M); part.castShadow = o.castShadow; part.receiveShadow = o.receiveShadow; part.renderOrder = o.renderOrder; part.userData.door = true; part.userData.of = o; hinge.add(part); o.geometry = make(rest.length ? rest : box.slice(0, 3)); any = true;
  }
  if (!any) return (m.door = null); hinge.rotation.order = 'YXZ'; m.body.add(hinge); m.door = hinge; hinge.userData.side = s; return hinge;
}
/** k: 0 shut, 1 as far as it goes. */
export function swing(v, k) { const d = doorOf(v); if (!d) return false; d.rotation.y = -d.userData.side * 1.12 * k; for (const p of d.children) p.visible = p.userData.of.visible; return true; }
