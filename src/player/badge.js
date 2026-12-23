// The EPG tiger on the guards' black suits: small on the breast, large across the back.
// Each patch is laid on the cloth itself and follows the same bones, so it bends with the jacket.
import * as THREE from 'three';
import { lamplit } from '../world/lamplight.js';

const S = 512, INK = '#0c0a09', FUR = '#e8861e', DEEP = '#b9560f', PALE = '#fff1d8', GOLD = '#f2b53c';
/** Half a shape is given, from the top round to the bottom; the other half is its mirror image. */
const both = (x, pts, fill) => { x.fillStyle = fill; for (const s of [-1, 1]) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(256 + a * s, b) : x.moveTo(256 + a * s, b))); x.closePath(); x.fill(); } };
const whole = (x, pts, fill, line = 0) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(256 + a, b) : x.moveTo(256 + a, b))); for (const [a, b] of [...pts].reverse()) x.lineTo(256 - a, b); x.closePath(); x.fillStyle = fill; x.fill(); if (line) { x.lineWidth = line; x.lineJoin = 'round'; x.strokeStyle = GOLD; x.stroke(); } };
export function drawBadge(x) {
  x.clearRect(0, 0, S, S);
  const head = [[0, 44], [50, 40], [84, 56], [104, 26], [142, 20], [160, 58], [146, 104], [162, 150], [158, 206], [184, 232], [150, 248], [160, 282], [118, 284], [92, 322], [44, 350], [0, 356]];
  whole(x, head, FUR, 12); whole(x, head, FUR);
  both(x, [[104, 44], [134, 38], [142, 62], [130, 88], [106, 70]], INK); both(x, [[112, 54], [130, 50], [134, 66], [124, 76]], PALE); // ears
  both(x, [[158, 206], [184, 232], [150, 248], [160, 282], [118, 284], [92, 322], [70, 300], [98, 262], [112, 216]], PALE); // cheeks
  both(x, [[28, 128], [78, 112], [106, 128], [92, 142], [46, 146]], PALE); // over the eyes
  whole(x, [[0, 210], [34, 222], [68, 248], [70, 288], [44, 318], [0, 326]], PALE); // muzzle
  whole(x, [[0, 322], [36, 318], [30, 342], [0, 350]], PALE); both(x, [[20, 132], [34, 176], [30, 216], [18, 222]], DEEP); // chin, the sides of the nose
  for (const p of [[[0, 48], [9, 50], [5, 112], [0, 124]], [[20, 46], [44, 44], [30, 78], [14, 104]], [[56, 48], [74, 56], [56, 84], [30, 108]], [[146, 112], [152, 130], [112, 134], [100, 126]], [[162, 156], [161, 178], [118, 170], [104, 158]], [[158, 200], [172, 218], [128, 206], [110, 192]], [[156, 254], [158, 268], [120, 248], [106, 232]], [[128, 284], [108, 302], [96, 276], [98, 262]]]) both(x, p, INK); // stripes
  both(x, [[26, 176], [44, 154], [78, 148], [96, 156], [80, 178], [48, 186]], INK); both(x, [[40, 173], [52, 160], [76, 156], [84, 160], [72, 173], [52, 178]], GOLD); both(x, [[56, 160], [68, 158], [66, 175], [57, 176]], INK); // eyes
  whole(x, [[0, 218], [28, 216], [32, 228], [12, 248], [0, 252]], INK); whole(x, [[0, 250], [4, 250], [4, 272], [0, 272]], INK); whole(x, [[0, 268], [28, 282], [54, 274], [48, 300], [26, 312], [0, 314]], INK); // nose and mouth
  both(x, [[24, 283], [40, 281], [33, 306]], PALE); both(x, [[16, 312], [27, 309], [22, 294]], PALE); // teeth
  x.font = '700 164px Inter'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = INK; x.strokeText('EPG', 256, 496); x.fillStyle = GOLD; x.fillText('EPG', 256, 496);
}
let cloth = null;
async function material() {
  await document.fonts.load('700 164px Inter'); const c = document.createElement('canvas'); c.width = c.height = S; drawBadge(c.getContext('2d')); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ name: 'badge', map, roughness: 0.78, transparent: true, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); lamplit(m); m.defines = { ...m.defines, PERSON: '' }; return m;
}
const ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
/** One square of cloth, `size` across, centred on (x, y) of the standing figure, seen from the front (1) or from behind (-1). */
function patch(meshes, x, y, size, side, n) {
  const hits = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { from.set(x + (i / n - 0.5) * size * side, y + (0.5 - j / n) * size, side * 2); ray.set(from, to.set(0, 0, -side)); hits.push(ray.intersectObjects(meshes, false)[0] ?? null); }
  const count = new Map(); for (const h of hits) if (h) count.set(h.object, (count.get(h.object) ?? 0) + 1); const on = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]; if (!on) return null;
  const g = on.geometry.attributes, pos = [], nor = [], uv = [], si = [], sw = [], idx = [], good = [];
  hits.forEach((h, k) => {
    good.push(h?.object === on); uv.push((k % (n + 1)) / n, 1 - Math.floor(k / (n + 1)) / n); if (!good[k]) { pos.push(0, 0, 0); nor.push(0, 0, 1); si.push(0, 0, 0, 0); sw.push(1, 0, 0, 0); return; }
    const f = [h.face.a, h.face.b, h.face.c]; const [a, b, c] = [A, B, C].map((o, q) => on.getVertexPosition(f[q], o)); on.worldToLocal(v.copy(h.point)); THREE.Triangle.getBarycoord(v, a, b, c, w); const bary = [w.x, w.y, w.z], p = new THREE.Vector3(), m = new THREE.Vector3(), bones = new Map();
    f.forEach((q, r) => { p.addScaledVector(v.fromBufferAttribute(g.position, q), bary[r]); m.addScaledVector(v.fromBufferAttribute(g.normal, q), bary[r]); for (let e = 0; e < 4; e++) { const s = g.skinWeight.getComponent(q, e) * bary[r]; if (s > 0) bones.set(g.skinIndex.getComponent(q, e), (bones.get(g.skinIndex.getComponent(q, e)) ?? 0) + s); } });
    p.addScaledVector(m.normalize(), 0.0045); /* just clear of the cloth, folds and all */ pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); const top = [...bones].sort((q, r) => r[1] - q[1]).slice(0, 4), sum = top.reduce((q, r) => q + r[1], 0); for (let e = 0; e < 4; e++) { si.push(top[e]?.[0] ?? 0); sw.push((top[e]?.[1] ?? 0) / sum); }
  });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; if (good[a] && good[b] && good[c] && good[d]) idx.push(a, c, b, b, c, d); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); o.setIndex(idx); return { on, geometry: o };
}
/** Sew both badges on a figure standing as it was made. Copies made from it afterwards wear them too. */
export async function sew(scene) {
  cloth ??= material(); const mat = await cloth; scene.updateMatrixWorld(true); const meshes = []; let tall = 0; scene.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingSphere(); o.computeBoundingBox(); tall = Math.max(tall, o.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y); if (o.material.name === 'cloth') meshes.push(o); } });
  const k = tall / 1.8; for (const [x, y, size, side, n] of [[0.098, 1.4, 0.1, 1, 14], [0, 1.37, 0.27, -1, 28]]) { const q = patch(meshes, x * k, y * k, size * k, side, n); if (!q) continue; const m = new THREE.SkinnedMesh(q.geometry, mat); m.name = 'badge'; m.position.copy(q.on.position); m.quaternion.copy(q.on.quaternion); m.scale.copy(q.on.scale); m.bind(q.on.skeleton, q.on.bindMatrix); m.bindMode = q.on.bindMode; m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; q.on.parent.add(m); }
  return scene;
}
