// Smoke and steam that rises from where something burns or boils: fire bowls in the bazaar, the workshop's fire, chimneys. It is worked out by the
// graphics card from the clock alone; all that is ever sent there is which eight fires are nearest.
import * as THREE from 'three';
import { propsIn, groundHeight } from './layout.js';
import { ESTATE, SHOP } from './estate-plan.js';
import { SITES, out } from './sites.js';
import { HEAT } from './heat.js';

const N = 8, EACH = 16;
/** x, y, z, how big, how dark (0 steam, 1 soot), and when. */
export const FIRES = (() => {
  const L = []; for (let i = -5; i < 5; i++) for (let j = -5; j < 5; j++) for (const p of propsIn(i, j, 1)) if (p.type === 'brazier') L.push({ x: p.x, y: groundHeight(p.x, p.z) + 0.72, z: p.z, size: 0.32, dark: 0.4, rise: 1.7, fire: 0.95 });
  for (const q of SITES) if (q.kind === 'works') for (const [a, b] of [[-0.3, -0.3], [0.32, -0.28]]) { const p = out(q, q.w * a, q.d * b); L.push({ x: p.x, y: groundHeight(p.x, p.z) + 15, z: p.z, size: 2.3, dark: 0.45, rise: 9 }); } L.push({ x: SHOP.fire.x, y: SHOP.floor + 0.5, z: SHOP.fire.z, size: 0.3, dark: 0.5, rise: 1.3, fire: 0.8, open: () => ESTATE.garage }); return L;
})();
export class Smoke {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('one', new THREE.InstancedBufferAttribute(new Float32Array(N * EACH * 2).map((_, i) => (i % 2 ? Math.floor(i / 2 / EACH) : ((i / 2) % EACH) / EACH)), 2)); g.instanceCount = N * EACH;
    this.fires = Array.from({ length: N }, () => new THREE.Vector4(0, -999, 0, 0)); this.how = Array.from({ length: N }, () => new THREE.Vector3()); this.extra = []; this.at = null; this.u = { fires: { value: this.fires }, how: { value: this.how }, time: { value: 0 }, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, amb: { value: new THREE.Color() }, wind: { value: new THREE.Vector2(0.5, 0.25) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: `attribute vec2 one; uniform vec4 fires[${N}]; uniform vec3 how[${N}]; uniform float time; uniform vec2 wind; varying vec2 vP; varying float vA, vDark, vSeed, vHot; varying vec3 vR, vU;
      void main(){ int i = int(one.y + 0.5); vec4 F = fires[i]; vec3 H = how[i]; vHot = 0.0; float life = 3.2 + H.y * 0.42, n = time / life + one.x + one.y * 0.37, t = fract(n), s = fract(sin((floor(n) + one.x * 31.0) * 12.9898 + one.y * 4.1) * 43758.5453); vSeed = s; vDark = H.x; vP = position.xy;
        vec3 c = F.xyz; c.y += H.y * (t * 1.25 - t * t * 0.35); float lean = t * t * H.y; c.xz += wind * lean * 0.62 + vec2(sin(s * 40.0 + t * 5.0), cos(s * 70.0 + t * 4.0)) * F.w * (0.25 + t * 0.9); float r = F.w * (0.34 + 1.75 * sqrt(t)); vA = smoothstep(0.0, 0.12, t) * pow(1.0 - t, 1.5) * step(0.001, F.w); float a = s * 6.28 + (s - 0.5) * t * 2.4; vec2 p = vec2(position.x * cos(a) - position.y * sin(a), position.x * sin(a) + position.y * cos(a)); if (H.z > 0.0 && one.x < 0.44) { float u = fract(time * (1.5 + one.x) + one.x * 7.0 + one.y * 0.31); vHot = mix(1950.0, 880.0, u * u * 0.9 + 0.1 * s); c = F.xyz + vec3(sin(time * 9.0 + one.x * 50.0) * 0.05, u * 0.62 - 0.14, cos(time * 8.0 + one.x * 70.0) * 0.05) * H.z; r = 0.17 * H.z * (1.0 - u * 0.72); vA = smoothstep(0.0, 0.1, u) * (1.0 - u); vSeed = one.x; } vec4 m = viewMatrix * vec4(c, 1.0); vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vP = p; vA *= smoothstep(0.4, 1.6, -m.z); m.xy += position.xy * r; vP = position.xy; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 sunD, sunC, amb; uniform float time; varying vec2 vP; varying float vA, vDark, vSeed, vHot; varying vec3 vR, vU; ${HEAT} float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float r = length(vP); if (r > 1.0) discard; vec2 q = vP * 1.7 + vSeed * 37.0; float w = n(q + time * 0.12) * 0.6 + n(q * 2.3 - time * 0.1) * 0.4, a = smoothstep(1.0, 0.15, r + (w - 0.5) * 0.9); if (vHot > 0.0) { float K = vHot * (1.04 - 0.3 * r) , k = pow(K / 1900.0, 4.0); gl_FragColor = vec4(heat(K) * k * 3.4, a * vA * 0.85); if (gl_FragColor.a < 0.01) discard; 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return; } vec3 N = normalize(vR * vP.x + vU * vP.y + cross(vR, vU) * sqrt(max(0.0, 1.0 - r * r)) + (w - 0.5) * 0.6); float lit = 0.5 + 0.5 * dot(N, sunD); vec3 c = mix(vec3(0.94), vec3(0.17, 0.16, 0.155), vDark) * (amb + sunC * lit * lit); gl_FragColor = vec4(c, a * vA * mix(0.34, 0.55, vDark)); if (gl_FragColor.a < 0.004) discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); this.mesh.name = 'smoke'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; scene.add(this.mesh);
  }
  /** extra: fires that move or come and go (a wreck, an engine that has had enough): [{ x, y, z, size, dark, rise }]. */
  update(dt, eye, sky, on, extra = []) {
    this.mesh.visible = on; if (!on) return; this.u.time.value = (this.u.time.value + dt) % 7200; this.u.sunD.value.copy(sky.dir); const day = 1 - sky.night; this.u.sunC.value.copy(sky.sun.color).multiplyScalar(0.62 * (0.12 + 0.88 * day)); this.u.amb.value.copy(sky.hemi.color).multiplyScalar(0.1 + 0.36 * day);
    if (!this.at || extra.length || this.had || Math.hypot(eye.x - this.at.x, eye.z - this.at.z) > 4) { this.had = extra.length > 0; this.at = { x: eye.x, z: eye.z }; const L = FIRES.filter((f) => (!f.open || f.open()) && Math.hypot(f.x - eye.x, f.z - eye.z) < (f.size > 1 ? 420 : 55)).sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z)), P = [...extra.slice(0, 4), ...L].slice(0, N); for (let i = 0; i < N; i++) { const f = P[i]; if (f) { this.fires[i].set(f.x, f.y, f.z, f.size); this.how[i].set(f.dark, f.rise, f.fire ?? 0); } else this.fires[i].set(0, -999, 0, 0); } this.mesh.visible = P.length > 0; this.any = P.length > 0; } this.mesh.visible = !!this.any;
  }
}
