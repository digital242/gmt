// What the family garage does to a machine, as far as one can see it: its colour and its shine, its wheels, the light under its floor, how
// low it sits and what its number plate says. Any model can be dressed, and undressed again, without touching the others of its kind.
import * as THREE from 'three';
import { dyedShape } from './bikes.js';
import { lettering, vehicleMaterials } from './models.js';
import { FINISH, GLOW, HEIGHT, PAINTS, PLAIN, RIMS } from '../story/tune.js';

const made = new Map(), keep = (k, make) => { if (!made.has(k)) made.set(k, make()); return made.get(k); };
/** The paint of the whole street, with another shine. */
const coat = (id) => (id === 'gloss' ? vehicleMaterials().paint : keep(`coat ${id}`, () => { const m = vehicleMaterials().paint.clone(); m.onBeforeCompile = vehicleMaterials().paint.onBeforeCompile; m.customProgramCacheKey = vehicleMaterials().paint.customProgramCacheKey; m.name = `vehicle paint ${id}`; Object.assign(m, { metal: { metalness: 0.62, roughness: 0.34, envMapIntensity: 1 }, matte: { clearcoat: 0, roughness: 0.82, envMapIntensity: 0.35 }, pearl: { metalness: 0.3, roughness: 0.3, iridescence: 1, iridescenceIOR: 1.6, envMapIntensity: 0.95 }, chrome: { metalness: 1, roughness: 0.05, envMapIntensity: 1.25 } }[id]); return m; }));
const rim = (hex) => keep(`rim ${hex}`, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.55, name: 'vehicle rim' }));
/** One colour in a shape that has several: whatever is painted like most of it. */
const recolour = new WeakMap();
function repaint(geo, hex) {
  let R = recolour.get(geo); if (!R) recolour.set(geo, (R = new Map())); if (R.has(hex)) return R.get(hex); const c = geo.attributes.color, n = c.count, seen = new Map(), at = (i) => `${c.getX(i).toFixed(2)} ${c.getY(i).toFixed(2)} ${c.getZ(i).toFixed(2)}`; for (let i = 0; i < n; i++) { const k = at(i); seen.set(k, (seen.get(k) ?? 0) + 1); } const most = [...seen].sort((a, b) => b[1] - a[1])[0][0];
  const g = geo.clone(), o = g.attributes.color, q = new THREE.Color(hex); for (let i = 0; i < n; i++) if (at(i) === most) o.setXYZ(i, q.r, q.g, q.b); R.set(hex, g); return g;
}
const halo = () => keep('halo', () => { const N = 64, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.min(1, Math.hypot((x + 0.5) / N - 0.5, (y + 0.5) / N - 0.5) * 2), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * (1 - r) ** 1.6); } const t = new THREE.DataTexture(d, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
/** m: a model. look: what is fitted (see story/tune.js), or PLAIN to put it back as it was. S: the numbers of the vehicle. False while its shape is still on its way. */
export function dressUp(m, look = PLAIN, S = {}) {
  if (m.ready === false) return false; const hex = PAINTS[look.paint][1], shine = coat(FINISH[look.finish].id), R = RIMS[look.rims][1], M = vehicleMaterials(), wheels = new Set(), plates = []; for (const w of [...(m.wheels ?? []), m.front, m.rear, ...(m.knuckles ?? [])]) w?.traverse((o) => wheels.add(o));
  m.root.traverse((o) => { if (!o.isMesh) return; if (o.userData.plate) { plates.push(o); return; } const was = (o.userData.was ??= { geo: o.geometry, mat: o.material }), P = o.userData.part, metal = was.mat === M.paint || was.mat === M.chrome;
    if (wheels.has(o)) { if (metal) o.material = R === null ? was.mat : rim(R); return; } if (was.mat !== M.paint) return; const own = P ? P.coat : true; if (!own) return; o.material = shine; o.geometry = hex === null ? was.geo : P ? dyedShape(P, hex) : repaint(was.geo, hex); });
  for (const o of plates) { const q = o.userData.plate; if (q.now === look.plate) continue; q.now = look.plate; q.was ??= o.material; if (!look.plate) { o.material = q.was; continue; } const n = lettering(look.plate, q.w, q.h, '#101010', '#f7f6f1'); n.geometry.dispose(); o.material = n.material; }
  const g = GLOW[look.glow][1]; if (g !== null && !m.under) { m.under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: halo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.under.rotation.x = -Math.PI / 2; m.under.position.y = 0.035; m.under.renderOrder = 2; m.root.add(m.under); }
  if (m.under) { m.under.visible = g !== null; if (g !== null) { m.under.material.color.setHex(g).multiplyScalar(1.5); m.under.scale.set(S.wheels > 2 ? 3.5 : 1.7, (S.base ?? 1.5) * (S.wheels > 2 ? 2.15 : 1.9), 1); } }
  m.lift = S.wheels > 2 ? HEIGHT[look.height].y : 0; m.worn = look; return true;
}
