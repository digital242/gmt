// Sun, sky, haze and drifting dust. The time of day is a single number, so it can be swept smoothly in front of the player.
import * as THREE from 'three';
import { clamp, damp, lerp, smooth } from '../core/math.js';
import { isBelow } from './layout.js';

// t: 0 sunrise, 0.5 noon, 1 sunset, 1..2 night
const KEYS = [
  { t: 0.0, sun: 0xff9a5c, si: 1.6, top: 0x4a6a9c, hor: 0xf0b080, sky: 0xb8b4cc, gnd: 0x8a6a50, hi: 1.0 },
  { t: 0.16, sun: 0xffc48c, si: 3.3, top: 0x5b8fc4, hor: 0xf2d0a2, sky: 0xc8d0e0, gnd: 0xb89068, hi: 1.6 },
  { t: 0.5, sun: 0xfff0d8, si: 4.0, top: 0x3f7fc0, hor: 0xe6d6b8, sky: 0xcfe0f0, gnd: 0xb08c64, hi: 1.4 },
  { t: 0.82, sun: 0xffb866, si: 3.9, top: 0x4c83b4, hor: 0xf4c88a, sky: 0xc4cbdc, gnd: 0xc08c5c, hi: 1.75 },
  { t: 1.0, sun: 0xff7a3c, si: 1.4, top: 0x35406e, hor: 0xe8824c, sky: 0x9a88a8, gnd: 0x704c40, hi: 0.8 },
  { t: 1.2, sun: 0x8fa8e0, si: 0.7, top: 0x0c1430, hor: 0x2a3560, sky: 0x4a5c90, gnd: 0x2a2836, hi: 0.8 },
  { t: 1.8, sun: 0x8fa8e0, si: 0.7, top: 0x0c1430, hor: 0x2a3560, sky: 0x4a5c90, gnd: 0x2a2836, hi: 0.8 },
  { t: 2.0, sun: 0xff9a5c, si: 1.6, top: 0x4a6a9c, hor: 0xf0b080, sky: 0xb8b4cc, gnd: 0x8a6a50, hi: 1.0 },
];
export const TIME = { baby: 0.17, adult: 0.83 };
const DARK = 0x0c1d20;
const A = new THREE.Color(), B = new THREE.Color();

export class Sky {
  constructor(scene, renderer) {
    this.scene = scene; this.renderer = renderer; this.t = TIME.baby; this.mirrors = [];
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.035; scene.add(this.sun, this.sun.target); this.setShadowSpan(34);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0xffffff, 0.0072);
    this.u = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3() }, land: { value: new THREE.Color() }, night: { value: 0 }, cave: { value: 0 }, dark: { value: new THREE.Color(DARK) }, away: { value: 0 }, time: { value: 0 }, rain: { value: 0 }, haze: { value: 0.0072 ** 2 } }; this.away = 0; this.hor = new THREE.Color(); this.cave = 0; this.under = false; this.haze = new THREE.Color();
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 top, hor, sunC, sunD, land; uniform float night, cave, away, time, rain; uniform vec3 dark;
        float h1(float n){ return fract(sin(n) * 43758.5453); }
        float nz(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
        float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 1.7; a *= 0.5; } return v / 0.97; }
        void main(){ vec3 d = normalize(vD); float up = max(d.y, 0.0), s = max(dot(d, sunD), 0.0);
          vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.62, up), 0.62));
          c += sunC * (pow(s, 7.0) * 0.16 + pow(s, 60.0) * 0.28) * (1.0 - night);
          if (d.y > 0.004) { vec2 q = d.xz / (d.y + 0.12) * 0.85 + vec2(time * 0.0045, time * 0.0021); vec2 w = vec2(fb(q * 0.9 + 3.1), fb(q * 0.9 + 8.7)); float cover = 0.47 - 0.2 * rain, a = fb(q * 1.25 + w * 0.9), dens = smoothstep(cover, cover + 0.26, a); if (dens > 0.002) { vec2 toS = normalize(sunD.xz + 1e-4) * 0.16; float thick = smoothstep(cover, cover + 0.34, fb(q * 1.25 + w * 0.9 + toS)), edge = 1.0 - dens; vec3 litC = mix(hor * 1.06, vec3(1.0), 0.42 * (1.0 - night)) + sunC * (0.30 + 0.9 * pow(s, 10.0) * edge) * (1.0 - night) + sunC * 0.10 * night, dimC = mix(top, hor, 0.5) * mix(0.80, 0.55, rain); vec3 cc = mix(litC, dimC, thick * 0.72); c = mix(c, cc, dens * mix(0.86, 0.96, rain) * smoothstep(0.004, 0.16, d.y)); } float ci = fb(vec2(q.x * 0.5 + q.y * 0.2, q.y * 2.4) + 20.0); c = mix(c, mix(hor, vec3(1.0), 0.3) + sunC * 0.12 * (1.0 - night), smoothstep(0.55, 0.85, ci) * 0.26 * smoothstep(0.05, 0.4, d.y) * (1.0 - 0.7 * night)); }
          c += sunC * smoothstep(0.9994, 0.9998, s) * 5.0 * (1.0 - night); { float m = smoothstep(0.9988, 0.99915, s) * night, k = 0.74 + 0.26 * n2(d.xy * 90.0); c = mix(c, vec3(0.92, 0.95, 1.0) * k, m); c += vec3(0.30, 0.38, 0.56) * (pow(s, 90.0) * 0.6 + pow(s, 14.0) * 0.16) * night; }
          vec2 g = floor(d.xz / (d.y + 0.3) * 90.0); c += step(0.9965, h2(g)) * night * smoothstep(0.1, 0.4, d.y) * 0.7;
          float a = atan(d.x, d.z) * 9.0, r1 = 0.012 + 0.045 * nz(a * 0.8 + 3.0) + 0.012 * nz(a * 3.1), r2 = 0.004 + 0.03 * nz(a * 1.3 + 40.0);
          float fort = smoothstep(1.35, 1.2, abs(a + 21.0)) * (0.018 + 0.014 * step(0.5, fract(a * 1.6)) * step(0.35, h1(floor(a * 1.6)))); // a citadel on the western ridge
          c = mix(c, mix(hor, land, 0.34), smoothstep(0.0015, -0.0015, d.y - (r1 + fort) * (1.0 - away) + away * 0.004)); c = mix(c, mix(hor, land, 0.2), smoothstep(0.0015, -0.0015, d.y - r2 * (1.0 - away) + away * 0.004));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, dark, cave);
        }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome);
    // Dust hanging in the sun.
    const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random() * 18; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.dustU = { off: { value: new THREE.Vector3() }, time: { value: 0 }, col: { value: new THREE.Color() }, amt: { value: 1 } };
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.dustU, vertexShader: 'uniform vec3 off; uniform float time; varying float vA; void main(){ vec3 q = position + vec3(time * 0.35 + sin(time * 0.3 + position.y) * 0.4, sin(time * 0.4 + position.x * 2.0) * 0.3, time * 0.12); q = mod(q - off, 18.0) - 9.0 + off; vec4 m = viewMatrix * vec4(q, 1.0); vA = smoothstep(9.0, 4.0, length(q - off)) * smoothstep(0.5, 2.0, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = clamp(16.0 / -m.z, 1.0, 5.0); }', fragmentShader: 'uniform vec3 col; uniform float amt; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(col, vA * amt * 0.34 * smoothstep(0.5, 0.1, r)); }' })); this.dust.frustumCulled = false; scene.add(this.dust);
    this.pmrem = new THREE.PMREMGenerator(renderer); this.set(this.t); this.bakeReflections();
  }
  setShadowSpan(s) { const c = this.sun.shadow.camera; this.span = s; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 190 }); c.updateProjectionMatrix(); }

  set(t) {
    this.t = t; const m = ((t % 2) + 2) % 2; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].t <= m) i++;
    const a = KEYS[i], b = KEYS[i + 1], k = clamp((m - a.t) / (b.t - a.t), 0, 1), mix = (o, p) => o.copy(A.setHex(a[p])).lerp(B.setHex(b[p]), k);
    const day = m <= 1, ang = day ? lerp(0.12, Math.PI - 0.12, m) : lerp(0.5, Math.PI - 0.5, m - 1);
    this.dir = this.u.sunD.value.set(Math.cos(ang), Math.sin(ang) * 0.86 + 0.02, 0.42).normalize().clone();
    const edge = day ? 1 : clamp(Math.min(m - 1, 2 - m) / 0.08, 0, 1); this.night = this.u.night.value = day ? 0 : edge;
    mix(this.sun.color, 'sun'); this.sun.intensity = lerp(a.si, b.si, k) * (day ? 1 : edge); mix(this.hemi.color, 'sky'); mix(this.hemi.groundColor, 'gnd'); this.hemi.intensity = this.hemiBase = lerp(a.hi, b.hi, k);
    mix(this.u.top.value, 'top'); mix(this.u.hor.value, 'hor'); mix(this.u.sunC.value, 'sun'); mix(this.u.land.value, 'gnd'); const r = this.rain ?? 0; this.u.rain.value = r; if (r > 0) { const g = lerp(0.62, 0.07, this.night), h = A.setRGB(g * 0.9, g * 0.96, g * 1.04); this.sun.intensity *= 1 - 0.78 * r; this.hemi.intensity = this.hemiBase *= 1 + 0.12 * r; this.u.top.value.lerp(h, 0.82 * r); this.u.hor.value.lerp(h, 0.72 * r); this.u.sunC.value.multiplyScalar(1 - 0.8 * r); } this.hor.copy(this.u.hor.value); this.#clear();
  }
  /** Soft reflections for brass, eyes and glass, taken from the sky itself. */
  bakeReflections() { const s = new THREE.Scene(), d = this.dome.clone(); s.add(d); const old = this.scene.environment; this.scene.environment = this.pmrem.fromScene(s, 0.02, 0.1, 2000).texture; this.scene.environmentIntensity = 0.4; for (const m of this.mirrors) { m.envMap = this.scene.environment; m.needsUpdate = true; } old?.dispose(); }
  /** Paint, chrome and water reflect more of the sky than plaster does. */
  reflect(...m) { this.mirrors.push(...m); for (const q of m) q.envMap = this.scene.environment; }

  /** Dust hangs over the old town. By the sea, in the jungle and in the city the air is clearer, and the horizon is the colour of the sky. */
  #clear() { const k = this.away; this.u.away.value = k; this.u.hor.value.copy(this.hor).lerp(this.u.top.value, 0.4 * k); this.haze.copy(this.u.hor.value); this.u.haze.value = this.thick() ** 2; }
  thick() { return lerp(0.0072, 0.0049, this.away) * (1 + 0.75 * (this.rain ?? 0)); }
  /** The haze belongs to wherever the camera is: warm above, the colour of old copper below, thick and green under water. It changes with the steps you take, never by itself. */
  #air(p, dt) {
    const b = p.y < -14 ? 1 : isBelow(p.x, p.z, p.y) ? smooth(-20.5, -29, p.z) : 0; this.cave += (b - this.cave) * damp(9, dt); if (Math.abs(b - this.cave) < 0.002) this.cave = b; const k = (this.u.cave.value = this.cave), fog = this.scene.fog;
    if (this.under) { fog.density = 0.13 - 0.045 * k; fog.color.setHex(0x2b6a5e).lerp(B.setHex(0x0b4a47), k); } else { fog.density = lerp(this.thick(), 0.0098, k); fog.color.copy(this.haze).lerp(B.setHex(DARK), k); }
    fog.color.getRGB(this.u.dark.value, THREE.SRGBColorSpace); this.dustU.col.value.copy(this.sun.color).lerp(B.setHex(0x9a6a3a), k); this.renderer.toneMappingExposure = lerp(0.86, 1.12, k);
  }

  update(dt, focus, camera) {
    this.u.time.value += dt;
    const glow = this.night * smooth(1960, 2120, camera.position.x) * (1 - this.cave); this.hemi.intensity = this.hemiBase * (1 + glow * 3.4); // a city is never quite dark
    const p = camera.position, want = this.wide && p.y > -4 ? smooth(196, 330, Math.max(Math.abs(p.x), Math.abs(p.z))) : 0; if (want !== this.away) { this.away += (want - this.away) * damp(2.5, dt); if (Math.abs(want - this.away) < 0.004) this.away = want; this.#clear(); } this.#air(p, dt);
    // The shadow frame moves in whole texels so edges never shimmer.
    const texel = (this.span * 2) / this.sun.shadow.mapSize.x, f = new THREE.Vector3(Math.round(focus.x / texel) * texel, focus.y, Math.round(focus.z / texel) * texel);
    this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(this.dir, 95); this.dome.position.copy(camera.position); this.dustU.off.value.copy(camera.position); this.dustU.time.value += dt;
  }
}
