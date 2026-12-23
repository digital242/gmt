// Every surface texture is painted in code at start-up. No image files to download or license.
import * as THREE from 'three';
import { hash2 } from '../core/math.js';
import { LAMP_GLSL, LIGHT, lamplit } from './lamplight.js';

const S = 256;
/** Tileable fractal noise. */
const tile = (x, y, f, seed) => { let v = 0, a = 0.5; for (let o = 0; o < 4; o++) { const w = f << o, u = (x / S) * w, q = (y / S) * w, xi = Math.floor(u), yi = Math.floor(q), s = (t) => t * t * (3 - 2 * t), k = s(u - xi), l = s(q - yi), h = (i, j) => hash2(((i % w) + w) % w, ((j % w) + w) % w, seed + o); v += a * ((h(xi, yi) * (1 - k) + h(xi + 1, yi) * k) * (1 - l) + (h(xi, yi + 1) * (1 - k) + h(xi + 1, yi + 1) * k) * l); a *= 0.5; } return v / 0.9375; };

function paint(fn, repeatAniso = 8, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = fn(x, y), o = (y * S + x) * 4; d.data[o] = v[0] * 255; d.data[o + 1] = v[1] * 255; d.data[o + 2] = v[2] * 255; d.data[o + 3] = 255; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = repeatAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grey = (v, warm = 0.03) => [Math.min(1, v + warm * 0.5), v, Math.max(0, v - warm)];
const blockAt = (x, y, cols, rows) => { const j = Math.floor((y / S) * rows), off = j % 2 ? 0.5 : 0, u = (x / S) * cols + off, i = Math.floor(u), v = (y / S) * rows; return { i: i % cols, j, e: Math.min(u - i, i + 1 - u) * (S / cols), f: Math.min(v - j, j + 1 - v) * (S / rows) }; };

export function makeMaterials() {
  const plaster = paint((x, y) => { const n = tile(x, y, 4, 1), fine = tile(x, y, 32, 5), crack = Math.abs(tile(x, y, 6, 9) - 0.5) < 0.006 ? 0.12 : 0, peel = tile(x, y, 5, 14) > 0.66 ? 0.1 : 0; return grey(0.74 + n * 0.2 + fine * 0.1 - crack - peel); });
  const stone = paint((x, y) => { const b = blockAt(x, y, 4, 8), t = hash2(b.i, b.j, 3), m = Math.min(b.e, b.f) < 1.6 ? 0.3 : 0, n = tile(x, y, 24, 8); return grey(0.7 + t * 0.16 + n * 0.18 - m, 0.05); });
  const flag = paint((x, y) => { const b = blockAt(x, y, 5, 5), t = hash2(b.i, b.j, 21), edge = Math.min(b.e, b.f), m = edge < 1.8 ? 0.28 : edge < 4 ? 0.06 : 0, n = tile(x, y, 20, 28); return grey(0.6 + t * 0.2 + n * 0.22 - m, 0.05); });
  const dust = paint((x, y) => { const n = tile(x, y, 4, 40), f = tile(x, y, 48, 41), peb = f > 0.76 ? -0.16 : 0; return grey(0.68 + n * 0.22 + f * 0.12 + peb, 0.05); });
  const wood = paint((x, y) => { const p = Math.floor((x / S) * 6), g = tile((x * 6) % S, y / 4, 16, p + 50), seam = (x % (S / 6)) < 2 ? 0.35 : 0; return grey(0.62 + g * 0.34 + hash2(p, 1, 9) * 0.1 - seam, 0.06); });
  const cloth = paint((x, y) => { const w = ((x >> 1) + (y >> 1)) % 2 ? 0.06 : 0; return grey(0.86 + tile(x, y, 8, 61) * 0.14 - w, 0); });

  const rock = paint((x, y) => { const n = tile(x, y, 3, 71), f = tile(x, y, 14, 72), k = Math.abs(tile(x, y, 5, 73) - 0.5) < 0.02 ? 0.16 : 0; return grey(0.5 + n * 0.32 + f * 0.24 - k, 0.05); });
  const tin = paint((x, y) => { const r = 0.5 + 0.5 * Math.sin((x / S) * Math.PI * 2 * 14), rust = tile(x, y, 5, 81) > 0.58 ? 0.2 : 0; return [0.6 + r * 0.32 + rust * 0.5, 0.6 + r * 0.32 - rust * 0.4, 0.6 + r * 0.32 - rust]; });

  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, ...o });
  const M = {
    plaster: std({ map: plaster }), stone: std({ map: stone, roughness: 0.88 }), wood: std({ map: wood, roughness: 0.8 }),
    cloth: std({ map: cloth, side: THREE.DoubleSide }), dark: std({ roughness: 0.6 }), metal: std({ roughness: 0.42, metalness: 0.65 }), paint: std({ roughness: 0.35 }),
    clay: std({ roughness: 0.9 }), leaf: std({ roughness: 0.8, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
    flag: std({ map: flag, roughness: 0.72 }), rock: std({ map: rock }), tin: std({ map: tin, roughness: 0.6, metalness: 0.15 }),
  };
  // Ground: dust everywhere, flagstones blended in where `pave` says so.
  M.ground = std({ map: dust });
  M.ground.onBeforeCompile = (s) => {
    s.uniforms.flagMap = { value: flag };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pave; varying float vPave;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPave = pave;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D flagMap; varying float vPave;').replace('#include <map_fragment>', `
      vec3 dustC = texture2D(map, vMapUv).rgb * mix(0.86, 1.1, texture2D(map, vMapUv * 0.11).r);
      vec3 flagC = texture2D(flagMap, vMapUv * 1.55).rgb;
      float k = smoothstep(0.42, 0.8, vPave * 0.72 + (1.0 - texture2D(map, vMapUv * 0.23).r) * 0.75 + (flagC.r - 0.5) * 0.45);
      diffuseColor.rgb *= mix(dustC * vec3(1.0, 0.86, 0.66), flagC * vec3(1.12, 0.82, 0.56), k);`);
  };
  // Still water: two drifting sets of small waves, rings around whoever is in it, and the floor showing through when you look down.
  M.water = new THREE.MeshStandardMaterial({ color: 0x2c5a52, roughness: 0.07, metalness: 0.1, transparent: true, opacity: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.75, depthWrite: false });
  const u = (M.water.userData.u = { time: { value: 0 }, who: { value: new THREE.Vector4(0, 0, 0, 0) } });
  M.water.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { wTime: u.time, wWho: u.who });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float wTime; uniform vec4 wWho;').replace('#include <normal_fragment_maps>', `
      vec2 q = vW.xz; float t = wTime; vec2 g = vec2(0.0);
      g += vec2(0.8, 0.6) * cos(dot(q, vec2(0.8, 0.6)) * 3.1 + t * 1.1) * 0.022; g += vec2(-0.5, 0.86) * cos(dot(q, vec2(-0.5, 0.86)) * 4.7 - t * 1.5) * 0.017;
      g += vec2(0.2, -0.98) * cos(dot(q, vec2(0.2, -0.98)) * 9.3 + t * 2.3 + sin(q.x * 1.7)) * 0.012; g += vec2(0.97, -0.24) * cos(dot(q, vec2(0.97, -0.24)) * 13.0 - t * 2.9 + sin(q.y * 2.1)) * 0.009;
      vec2 d = q - wWho.xy; float r = length(d) + 1e-3; g += d / r * cos(r * 9.0 - t * 7.0) * exp(-r * 0.75) * 0.2 * wWho.z;
      vec3 wn = normalize(vec3(-g.x, 1.0, -g.y)); if (cameraPosition.y < vW.y) wn = -wn; normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
      .replace('#include <opaque_fragment>', `float look = abs(dot(normalize(vViewPosition), normal)); diffuseColor.a = cameraPosition.y < vW.y ? 0.55 : mix(0.97, 0.62, pow(look, 1.4)); #include <opaque_fragment>`.replace('; #include', ';\n#include'));
  };
  // The lake under the city has no sky to reflect, so it reflects the lamps: a few steps along the mirrored view through the block of light.
  M.lake = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...LIGHT, wTime: u.time, wWho: u.who, air: { value: new THREE.Color(0x0a1f20) } },
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
    fragmentShader: `varying vec3 vW; uniform float wTime; uniform vec4 wWho; uniform vec3 air; ${LAMP_GLSL}
      void main(){ vec2 q = vW.xz; float t = wTime; vec2 g = vec2(0.0);
        g += vec2(0.6, 0.8) * cos(dot(q, vec2(0.6, 0.8)) * 1.9 + t * 0.8) * 0.020; g += vec2(-0.7, 0.7) * cos(dot(q, vec2(-0.7, 0.7)) * 3.7 - t * 1.2) * 0.017; g += vec2(0.2, -0.98) * cos(dot(q, vec2(0.2, -0.98)) * 8.3 + t * 1.9 + sin(q.x * 1.7)) * 0.016; g += vec2(0.97, -0.24) * cos(dot(q, vec2(0.97, -0.24)) * 14.0 - t * 2.6 + sin(q.y * 2.1)) * 0.012;
        vec2 e = q - wWho.xy; float r = length(e) + 1e-3; g += e / r * cos(r * 9.0 - t * 7.0) * exp(-r * 0.75) * 0.2 * wWho.z;
        vec3 v = cameraPosition - vW; float far = length(v); v /= far; bool under = v.y < 0.0; vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); if (under) n = -n; float look = clamp(dot(v, n), 0.0, 1.0), fr = 0.04 + 0.96 * pow(1.0 - look, 5.0);
        vec3 d = reflect(-v, n), sum = vec3(0.0); if (!under) { d.y = abs(d.y) + 0.02; d = normalize(d); float s = 0.7; for (int i = 0; i < 9; i++) { sum += lampAt(vW + d * s) * min(1.0, 0.35 + s * 0.06); s *= 1.55; } sum *= 0.2; }
        vec3 here = lampAt(vW + vec3(0.0, 0.9, 0.0)), body = vec3(0.010, 0.045, 0.045) + here * vec3(0.05, 0.13, 0.11); vec3 c = under ? vec3(0.05, 0.30, 0.27) + here * 0.35 : mix(body, sum + body * 0.4, clamp(fr * 1.6 + 0.10, 0.0, 1.0));
        gl_FragColor = vec4(c, under ? 0.5 : mix(0.98, 0.7, pow(look, 1.3)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(air, gl_FragColor.rgb, exp(-far * far * 0.00009)); }` });
  // The soft glow round every flame.
  M.halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tall: { value: 720 }, time: u.time },
    vertexShader: 'attribute vec4 tint; attribute float size; uniform float tall, time; varying vec3 vC; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); float d = -m.z, f = 0.93 + 0.07 * sin(time * (5.0 + fract(position.x) * 4.0) + position.z * 7.0); vC = tint.rgb * tint.a * f * exp(-d * d * 0.00012) * smoothstep(0.4, 2.0, d); gl_Position = projectionMatrix * m; gl_Position.z -= 0.0006 * gl_Position.w; gl_PointSize = min(size * tall * projectionMatrix[1][1] * 0.5 / max(d, 0.1), 700.0); }',
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (a * a * 0.55 + a * a * a * a * 0.9), 1.0); }' });
  for (const m of Object.values(M)) if (m !== M.water) lamplit(m);
  for (const [k, m] of Object.entries(M)) m.name = k;
  return M;
}
