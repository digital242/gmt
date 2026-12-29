// What stands on the horizon: plain blocks in the colour of the haze, one for every house in both towns, so that each can be
// seen from the other. They stand just inside the real houses, and disappear behind them as those are built.
import { bend } from './bend.js';
import * as THREE from 'three';
import { Batch } from './batch.js';
import { formOf, sides } from './forms.js';
import { HALF, LOTS, groundHeight } from './layout.js';
import { PLOTS, TOWERS, heightOf } from './metro-plan.js';

const block = (b, x0, z0, x1, z1, y0, y1, k = 0.6) => b.box('far', x0 + k, y0, z0 + k, x1 - k, y1 - k, z1 - k, 0xffffff, { ao: 1 });
const mesh = (b, mat) => { const g = b.geometries()[0][1], m = new THREE.Mesh(g, mat); m.renderOrder = -5; m.matrixAutoUpdate = false; return m; };
export class Skyline {
  constructor(scene, sky, night) {
    const mat = new THREE.ShaderMaterial({ uniforms: { hor: sky.u.hor, land: sky.u.land, dusk: night, haze: sky.u.haze, away: sky.u.away, above: sky.u.above, look: { value: 1 } }, vertexShader: 'varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vW, vN; uniform vec3 hor, land; uniform float dusk, haze, away, above; float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        void main(){ float d = length(vW - cameraPosition); if (d < 96.0) discard; float air = min(0.86 - 0.12 * away - 0.3 * above, 1.0 - exp(-d * d * haze * (1.0 - 0.93 * above))); air = mix(air, 0.955, smoothstep(mix(320.0, 900.0, above), mix(1900.0, 3300.0, above), d)); vec3 c = mix(land, hor, 0.3) * (0.62 + 0.3 * max(0.0, dot(vN, normalize(vec3(-0.4, 0.5, 0.5))))); vec2 g = vec2((vW.x + vW.z) / 3.2, vW.y / 3.5), id = floor(g), f = fract(g); float w = step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75) * step(0.5, abs(vN.x) + abs(vN.z)); c += vec3(1.0, 0.72, 0.4) * w * step(0.62, hh(id)) * dusk * 1.1; c = mix(c, hor, air); if (dusk > 0.0) c += vec3(1.0, 0.7, 0.4) * w * step(0.62, hh(id)) * dusk * 0.12;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const a = new Batch(), b = new Batch(), set = (B, q, draw) => { const from = new Map([...B.parts].map(([m, p]) => [m, p.pos.length])), s = Math.sin(q.yaw), c = Math.cos(q.yaw); draw(q.w / 2, q.d / 2); for (const [m, p] of B.parts) for (let i = from.get(m) ?? 0; i < p.pos.length; i += 3) for (const [A, u, v] of [[p.pos, q.x, q.z], [p.nor, 0, 0]]) { const x = A[i], z = A[i + 2]; A[i] = u + x * c + z * s; A[i + 2] = v - x * s + z * c; } }; for (const p of PLOTS) { if (p.kind === 'kesari') { const T = TOWERS.kesari; block(a, T.x0, T.z0, T.x1, T.z1, -1, T.h); } else if (p.floors && p.kind === 'office') set(a, p.at ?? { x: p.cx, z: p.cz, yaw: 0, w: p.x1 - p.x0, d: p.z1 - p.z0 }, (w, d) => { block(a, -w, -d, w, d, -1, 4.6); for (const t of formOf(p.seed, w * 2, d * 2, 4.6, heightOf(p))) { const k = 0.95; sides({ ring: t.ring.map(([x, z]) => [x * k, z * k]), up: (t.up ?? t.ring).map(([x, z]) => [x * k, z * k]), y0: t.y0, y1: t.y1 - 0.8 }, (pts, n) => a.poly('far', pts, n, 0xffffff)); } }); else if (p.floors && p.at) set(a, p.at, (w, d) => block(a, -w, -d, w, d, -1, heightOf(p), p.floors > 12 ? 3 : 1)); else if (p.floors) block(a, p.x0, p.z0, p.x1, p.z1 - (p.kind === 'bank' ? 4 : p.kind === 'cinema' ? 6 : 0), -1, p.kind === 'cinema' ? 13 : heightOf(p), p.floors > 12 ? 3 : 1); }
    for (const l of LOTS) if (l.kind === 'house') { const q = l.at ?? { x: l.cx, z: l.cz, yaw: 0, w: l.x1 - l.x0, d: l.z1 - l.z0 }, y = groundHeight(q.x, q.z); set(b, q, (w, d) => block(b, -w, -d, w, d, y - 2, y + l.floors * 3.3 - 0.4, 0.5)); } for (const s of [-1, 1]) for (const flat of [true, false]) for (let u = -HALF; u < HALF; u += 12) { if (!flat && Math.abs(u + 6 - s * 36) < 12) continue; const at = (k) => (flat ? bend(k, s * (HALF + 2.5)) : bend(s * (HALF + 2.5), k)), p = at(u), q = at(u + 12); set(b, { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, yaw: Math.atan2(q.x - p.x, q.z - p.z), w: 5, d: Math.hypot(q.x - p.x, q.z - p.z) }, (w, d) => block(b, -w, -d, w, d, -3, 11, 0.4)); }
    this.city = mesh(a, mat); this.town = mesh(b, mat); scene.add(this.city, this.town);
  }
  /** The city is only there once the years have passed. */
  update(era, p, deep) { const up = deep === 'above'; this.city.visible = up && !!era; this.town.visible = up && p.x > 60; }
}
