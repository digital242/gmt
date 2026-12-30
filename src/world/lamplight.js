// Light under the ground. Several hundred lamps are far too many for ordinary light sources, so at start-up they are all
// poured into one small block of 3D pixels: how much light, what colour, and from which way. Every surface and every person
// under the city looks itself up in it. Above the ground none of this applies and the sun does the work.
import * as THREE from 'three';
import { GYM } from './gym-plan.js';
import { LIBAAS } from './libaas-plan.js';
import { estateLamps } from './estate-plan.js';
import { groundHeight, propsIn } from './layout.js';
import { POSTS } from './metro-plan.js';
import { lampsIn } from './land-build.js';
import { ROOMS } from './showroom-plan.js';
import { BASE_LAMPS } from './base-plan.js';
import { PLACE_LAMPS } from './sites.js';
import { LAMPS, LANTERNS, TOWER, ring } from './below-plan.js';
import { LAMPS2, LANTERNS2 } from './deep-plan.js';

const TOP = 3.2, lin = new THREE.Color(), throat = (l) => l.z > -206 && l.z < -130 && Math.abs(l.x) < 34;
/** Two blocks: one over Diya Ghat, one over everything up the river. Both hold the bend in the tunnel between them, and it is there, where neither place can be seen from the other, that one is changed for the other. */
export const BLOCKS = [
  { lo: [-93, -62, -206], size: [186, 58, 255], n: [84, 29, 115], lamps: [...LAMPS, ...LAMPS2.filter(throat)], lanterns: LANTERNS, tower: true },
  { lo: [-190, -100, -494], size: [410, 92, 366], n: [160, 36, 143], lamps: LAMPS2, lanterns: LANTERNS2 },
];
/** Pure sums, so it can be tested. A block can be poured all at once or a lamp at a time. */
export class Pour {
  constructor(b) { this.b = b; const n = b.n[0] * b.n[1] * b.n[2]; this.sum = new Float32Array(n * 3); this.way = new Float32Array(n * 3); this.step = b.size.map((s, i) => s / b.n[i]); this.light = new Uint8Array(n * 4); this.from = new Uint8Array(n * 4); this.n = n; }
  put(x, y, z, hex, r, k) {
    const { b: { lo: LO, n: N, tower }, sum, way, step } = this, inside = (x, z) => tower && ring(x, z) < TOWER.out - 0.6; lin.setHex(hex); const home = inside(x, z), a = [x, y, z].map((v, i) => Math.max(0, Math.floor((v - r - LO[i]) / step[i]))), b = [x, y, z].map((v, i) => Math.min(N[i] - 1, Math.ceil((v + r - LO[i]) / step[i])));
    for (let j = a[1]; j <= b[1]; j++) for (let l = a[2]; l <= b[2]; l++) for (let i = a[0]; i <= b[0]; i++) {
      const px = LO[0] + (i + 0.5) * step[0], py = LO[1] + (j + 0.5) * step[1], pz = LO[2] + (l + 0.5) * step[2], dx = x - px, dy = y - py, dz = z - pz, d = Math.hypot(dx, dy, dz); if (d >= r || (py < -13 && inside(px, pz) !== home)) continue;
      const w = (k * (1 - d / r) ** 1.6) / (1 + d * d * 0.09), o = (j * N[2] + l) * N[0] + i, q = w / (d + 1.4); sum[o * 3] += lin.r * w; sum[o * 3 + 1] += lin.g * w; sum[o * 3 + 2] += lin.b * w; way[o * 3] += dx * q; way[o * 3 + 1] += dy * q; way[o * 3 + 2] += dz * q; }
  }
  /** Turn the sums into pixels, `count` of them at a time. */
  set(from = 0, count = this.n) { const { sum, way, light, from: dir } = this, end = Math.min(this.n, from + count); for (let i = from; i < end; i++) { let t = 0; for (let c = 0; c < 3; c++) { const v = sum[i * 3 + c]; t += v; light[i * 4 + c] = Math.min(255, Math.sqrt(v / TOP) * 255); dir[i * 4 + c] = 128; } t /= 2.2; if (t > 1e-4) for (let c = 0; c < 3; c++) dir[i * 4 + c] = Math.max(0, Math.min(255, 128 + (way[i * 3 + c] / t) * 127)); light[i * 4 + 3] = dir[i * 4 + 3] = 255; } return end; }
  /** Yields between lamps, so that it can be spread over many frames. only: which lamps. */
  *run(only = (l) => !l.dark) { for (const l of this.b.lamps) if (only(l)) { this.put(l.x, l.y, l.z, l.c, l.r * 1.25, l.k * 1.15); yield; } for (const l of this.b.lanterns) if (only(l)) { this.put(l.x, l.y + 0.3, l.z, l.c, 15, 0.42 * l.s); yield; } for (let i = 0; i < this.n;) { i = this.set(i, 24000); yield; } return this; }
}
export function pour(k = 0, only) { const p = new Pour(BLOCKS[k]); for (const _ of p.run(only)); return p; }
const tex = (data, N) => { const t = new THREE.Data3DTexture(data, N[0], N[2], N[1]); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const p = pour(), COUNT = 12, NEAR = 12;
export const LIGHT = { lampC: { value: tex(p.light, p.b.n) }, lampD: { value: tex(p.from, p.b.n) }, lampLo: { value: new THREE.Vector3(...p.b.lo) }, lampSize: { value: new THREE.Vector3(...p.b.size) }, roomOn: { value: 0 }, yard: { value: Array.from({ length: NEAR }, () => new THREE.Vector4(0, -999, 0, 0)) }, yardOn: { value: 0 }, lampFeet: { value: Array.from({ length: COUNT }, () => new THREE.Vector4(0, -999, 0, 0)) } };
const pots = [{ p, c: LIGHT.lampC.value, d: LIGHT.lampD.value }, null]; let job = null, now = 0;
/** A little more of the second block, while there is time. ms: how much of it. Returns true once it is all there. */
export function pourOn(ms = 1.5, mended = false) { const q = pots[1]; if (q && (!mended || q.mended) && !job) return true; if (!job) { const P = q?.p ?? new Pour(BLOCKS[1]); job = { P, run: P.run(q ? (l) => l.dark : (l) => !l.dark || mended), mended }; } const t = performance.now(); let r; do r = job.run.next(); while (!r.done && performance.now() - t < ms); if (!r.done) return false; const P = job.P; if (q) { q.c.needsUpdate = q.d.needsUpdate = true; q.mended = job.mended; } else pots[1] = { p: P, c: tex(P.light, P.b.n), d: tex(P.from, P.b.n), mended: job.mended }; job = null; return true; }
/** Forget what was poured up the river: another saved game may have it dark where this one is light. */
export function pourAgain() { job = null; if (pots[1]) { pots[1].c.dispose(); pots[1].d.dispose(); } pots[1] = null; if (now) see(0); }
/** Which block the eye is in. */
export function see(z) { const k = z < -166 && pots[1] ? 1 : 0; if (k === now) return k; now = k; const q = pots[k]; LIGHT.lampC.value = q.c; LIGHT.lampD.value = q.d; LIGHT.lampLo.value.set(...q.p.b.lo); LIGHT.lampSize.value.set(...q.p.b.size); return k; }
/** Who stands where: a little darkness under each pair of feet. */
export function stand(list) { const v = LIGHT.lampFeet.value; for (let i = 0; i < COUNT; i++) { const q = list[i]; if (q) v[i].set(q.x, q.y, q.z, 1); else v[i].set(0, -999, 0, 0); } }

// Above the ground a few real lamps are enough: the dozen nearest to you, street lamps and whatever hangs in the workshop and the haveli.
const posts = []; for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) for (const q of propsIn(i, j, 1)) { if (q.type === 'lamp') posts.push([q.x, groundHeight(q.x, q.z) + 3.35, q.z, 1.25, true]); if (q.type === 'brazier') posts.push([q.x, groundHeight(q.x, q.z) + 1.5, q.z, 0.62, true]); }
for (const q of POSTS) posts.push([q.x + q.dx * 2.1, 5.4, q.z + q.dz * 2.1, 2.7, true]);
/** The tailor's shop and the showroom are lit at any hour: nobody buys black cloth in the dark, nor a white car. */
const shop = []; { const r = ROOMS.wear; for (const x of [2483.4, 2490.6, 2498.2, 2505.2]) for (const z of [54, 59.4, 64.6]) shop.push([x, r.y + 3.7, z, 3.4, false]); for (const x of [2, 5, 8]) for (const z of [LIBAAS.z0 + 2.2, LIBAAS.z1 - 2.2]) shop.push([LIBAAS.x0 + x, LIBAAS.y + 2.75, z, 1.9, false]); const m = ROOMS.motors; for (const x of [2455.6, 2462.4, 2469, 2475.8]) for (const z of [54.4, 60.4, 66.4]) shop.push([x, m.y + 4.1, z, 3.9, false]); }
/** The lamps of the streets round about: worked out again whenever you have gone a little way. */
/** Lamps that somebody has driven into. */
export const DARK = new Set();
const lit = (L) => (DARK.size ? L.filter((q) => { for (const d of DARK) if (Math.abs(d.x - q[0]) < 2.6 && Math.abs(d.z - q[2]) < 2.6) return false; return true; }) : L);
const round = { x: 1e9, z: 1e9, list: [] }; function nearby(at) { if (Math.abs(at.x - round.x) + Math.abs(at.z - round.z) > 12) { round.x = at.x; round.z = at.z; const ci = Math.floor(at.x / 40), cj = Math.floor(at.z / 40); round.list = posts.filter((q) => Math.abs(q[0] - at.x) < 48 && Math.abs(q[2] - at.z) < 48); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of lampsIn(ci + i, cj + j)) round.list.push([q.x + q.dx * 2.1, q.y + (q.small ? 3.9 : 5.4), q.z + q.dz * 2.1, q.small ? 2 : 2.7, true]); } return lit(round.list); }
/** The street lamps near here: [x, y, z, how strong, whether it goes out by day]. */
export const lampsNear = (at) => nearby(at).filter((q) => q[4]);
/** Choose them. night: 0..1. Indoors they burn all day; in the street they only count once the sun has gone. */
export function burn(at, night, era) {
  const list = [...(era ? estateLamps() : []), ...(era ? [...PLACE_LAMPS, ...(at.x > 4900 ? BASE_LAMPS : [])].filter((q) => Math.abs(q[0] - at.x) < 32 && Math.abs(q[2] - at.z) < 32 && (!q[4] || night > 0.02)).map(([x, y, z, k, street, s]) => [x, y + Math.max(0, groundHeight(s.x, s.z)), z, k, street]) : []), ...(era ? shop : []), ...(night > 0.02 ? nearby(at) : [])].map((q) => ({ q, d: Math.hypot(q[0] - at.x, (q[1] - at.y) * 2.2, q[2] - at.z) })).filter((q) => q.d < 30).sort((a, b) => a.d - b.d).slice(0, NEAR), v = LIGHT.yard.value;
  LIGHT.yardOn.value = list.length; const edge = list.length === NEAR ? Math.max(12, list[NEAR - 1].d) : 30; v.forEach((o, i) => { const l = list[i]; if (!l) return o.set(0, -999, 0, 0); const [x, y, z, k, street] = l.q; o.set(x, y, z, k * (street ? night : 0.42 + night * 0.58) * Math.min(1, (edge - l.d) / 4 + (i < NEAR - 1 ? 0.12 : 0))); });
}

const f = (a) => a.map((v) => v.toFixed(2)).join(', ');
export const LAMP_GLSL = `
uniform highp sampler3D lampC; uniform highp sampler3D lampD; uniform vec3 lampLo, lampSize; uniform vec4 lampFeet[${COUNT}]; uniform float roomOn; uniform vec4 yard[${NEAR}]; uniform int yardOn;
bool roomIn(vec3 q){ return roomOn > 0.5 && all(greaterThan(q, vec3(${f([GYM.room.x0 - 0.14, GYM.y - 0.05, GYM.room.z0 - 0.2])}))) && all(lessThan(q, vec3(${f([GYM.room.x1 + 0.2, GYM.y + GYM.high + 0.03, GYM.room.z1 + 0.2])}))); }
/** Strip lights under the ceiling of the gym. dir and gloss: a second reading, for what shines. */
vec3 roomAt(vec3 q, vec3 n, vec3 r, float gloss, out vec3 shine){ const vec2 P[${GYM.lamps.length}] = vec2[](${GYM.lamps.map((l) => `vec2(${f([l.x, l.z])})`).join(', ')}); float e = 0.0, g = 0.0; for (int i = 0; i < ${GYM.lamps.length}; i++) { vec3 d = vec3(P[i].x, ${(GYM.y + GYM.high - 0.1).toFixed(2)}, P[i].y) - q; d.x -= clamp(d.x, -0.68, 0.68); float l2 = dot(d, d); d *= inversesqrt(l2 + 1e-4); e += max(0.0, dot(n, d) * 0.8 + 0.2) / (0.7 + l2 * 0.42); g += pow(max(0.0, dot(r, d)), mix(6.0, 220.0, gloss * gloss)) / (0.8 + l2 * 0.12); } shine = vec3(1.0, 0.96, 0.88) * g; float day = exp(-(q.x - ${GYM.room.x0.toFixed(2)}) * 0.55); return vec3(1.0, 0.95, 0.86) * (e * 1.12 + 0.2 + max(0.0, -n.y) * 0.34) + vec3(1.0, 0.82, 0.6) * day * (0.45 + 0.55 * max(0.0, -n.x)); }
vec3 lampCell(vec3 q){ return ((q - lampLo) / lampSize).xzy; }
vec3 lampAt(vec3 q){ vec3 c = texture(lampC, lampCell(q)).rgb; return c * c * ${TOP.toFixed(2)}; }
/** x: how far a place belongs to the dark (0 is the open air), y: how much daylight still finds its way in. */
vec2 lampDark(vec3 q){ if (q.y < -14.0) return vec2(1.0, 0.0); if (q.y > -4.4 || q.z > -20.02 || q.z < -54.2 || abs(q.x) > 9.9) return vec2(0.0, 1.0); return vec2(1.0, smoothstep(-28.0, -19.0, q.z)); }
vec3 lampAir(vec3 q, float up){ float h = smoothstep(-58.0, -26.0, q.y); return mix(vec3(0.020, 0.052, 0.058), vec3(0.075, 0.045, 0.034), h * 0.55 + up * 0.25); }
`;
const SHADE = `
{ mat3 toWorld = transpose(mat3(viewMatrix)); vec3 lp = cameraPosition - toWorld * vViewPosition; vec2 dk = lampDark(lp);
  if (dk.x > 0.5) {
    vec3 wn = toWorld * normal, wv = normalize(cameraPosition - lp); float day = dk.y * dk.y;
    vec3 near = lp + wn * 0.6, L = lampAt(near), D = texture(lampD, lampCell(near)).xyz * 2.0 - 1.0; float turn = dot(wn, D);
    float feet = 1.0; if (wn.y > 0.5) for (int i = 0; i < ${COUNT}; i++) { vec4 w = lampFeet[i]; vec2 e = lp.xz - w.xz + D.xz * 0.16; float h = lp.y - w.y; if (h < 0.35 && h > -1.2) feet *= 1.0 - 0.72 * exp(-dot(e, e) * 5.5) * smoothstep(-1.2, 0.0, h); }
    vec3 me = lampFeet[0].xyz + vec3(0.0, 1.5, 0.0) - lp; float own = lampFeet[0].w * 0.3 * exp(-dot(me, me) * 0.09) * (0.65 + 0.35 * dot(wn, normalize(me + vec3(0.0, 0.8, 0.0)))); // a little light of your own, so that a face is never lost
    vec3 E = (L * (0.52 + max(-0.4, turn) * 1.35) + lampAir(lp, wn.y) * 1.35 + vec3(1.0, 0.8, 0.6) * own) * feet;
    vec3 R = reflect(-wv, wn), S = lampAt(lp + R * mix(4.5, 1.6, material.roughness)); float fr = pow(1.0 - max(0.0, dot(wn, wv)), 5.0);
    reflectedLight.directDiffuse *= 0.0; reflectedLight.directSpecular *= 0.0; reflectedLight.indirectDiffuse *= day; reflectedLight.indirectSpecular *= day;
    reflectedLight.indirectDiffuse += E * material.diffuseContribution; reflectedLight.indirectSpecular += S * feet * (material.specularColor * material.specularF90 + fr * 0.25 * (1.0 - material.roughness)) * mix(1.3, 0.35, material.roughness);
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect *= 0.0; clearcoatSpecularIndirect *= day; clearcoatSpecularIndirect += lampAt(lp + R * 4.5) * (0.05 + fr * 0.6);
    #endif
  } else if (roomIn(lp)) {
    vec3 wn = toWorld * normal, wv = normalize(cameraPosition - lp), shine; float gloss = 1.0 - material.roughness; vec3 E = roomAt(lp, wn, reflect(-wv, wn), gloss, shine); float feet = 1.0;
    if (wn.y > 0.5) for (int i = 0; i < ${COUNT}; i++) { vec4 w = lampFeet[i]; vec2 e = lp.xz - w.xz; float h = lp.y - w.y; if (h < 0.35 && h > -1.2) feet *= 1.0 - 0.6 * exp(-dot(e, e) * 5.0) * smoothstep(-1.2, 0.0, h); }
    reflectedLight.indirectDiffuse = E * feet * material.diffuseContribution; reflectedLight.indirectSpecular = shine * feet * (material.specularColor * material.specularF90 + 0.03) * (0.4 + gloss);
    #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect = shine * 0.05;
    #endif
  }
  else {
  if (yardOn > 0) { vec3 wn = toWorld * normal, wv = normalize(cameraPosition - lp), ref = reflect(-wv, wn); float e = 0.0, g = 0.0, gloss = 1.0 - material.roughness; for (int i = 0; i < yardOn; i++) { vec4 w = yard[i]; vec3 d = w.xyz - lp; float l2 = dot(d, d); if (l2 > 110.0) continue; d *= inversesqrt(l2 + 1e-4); float fall = w.w * smoothstep(110.0, 30.0, l2) / (0.55 + l2 * 0.22); e += fall * max(0.0, dot(wn, d) * 0.78 + 0.22); g += fall * pow(max(0.0, dot(ref, d)), mix(4.0, 90.0, gloss)); }
    reflectedLight.indirectDiffuse += vec3(1.0, 0.64, 0.33) * e * 2.1 * material.diffuseContribution; reflectedLight.indirectSpecular += vec3(1.0, 0.7, 0.42) * g * gloss * 0.6; }
  #ifdef PERSON
  { vec3 wn = toWorld * normal, wv = normalize(cameraPosition - lp); float f = max(0.0, dot(wn, wv)), low = 0.5 - 0.5 * wn.y; // sunlit ground throws warm light back up at people, and the sky catches their edges
    vec3 bounce = hemisphereLights[0].groundColor * (0.34 + 0.5 * low) * f + hemisphereLights[0].skyColor * 0.55 * pow(1.0 - f, 3.0) * (0.4 + 0.6 * max(0.0, wn.y + 0.5)); reflectedLight.indirectDiffuse += bounce * material.diffuseContribution * 1.25; }
  #endif
  }
  }
`;
/** Teach a material to see by lamplight. Safe to call twice, and on anything. */
export function lamplit(m) {
  if (!m?.isMeshStandardMaterial || m.userData.lamplit) return m; m.userData.lamplit = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { was?.call(m, s, r); Object.assign(s.uniforms, LIGHT); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LAMP_GLSL}`).replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${SHADE}`); };
  m.customProgramCacheKey = () => `${key()} lamplit ${was}`; return m;
}
export const lamplitAll = (root) => root.traverse((o) => { for (const m of [o.material].flat()) lamplit(m); });
