// Every surface texture is painted in code at start-up. No image files to download or license.
import * as THREE from 'three';
import { hash2 } from '../core/math.js';
import { paintIcons } from './road-signs.js';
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

/** What stands in the windows of the shops: four of them side by side, shelves and all. */
function fronts() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), r = (h, a, b, w, d) => { x.fillStyle = h; x.fillRect(a, b, w, d); }, H = ['#c8402e', '#e0a030', '#2f7a6a', '#3a5a9a', '#8a3a6a', '#e8dcc0', '#5a8a3a', '#d86a2a'];
  for (let k = 0; k < 4; k++) { const X = k * 256; const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, ['#5a4632', '#6a5a48', '#33404a', '#54402e'][k]); g.addColorStop(1, '#241c16'); x.fillStyle = g; x.fillRect(X, 0, 256, 256); x.save(); x.beginPath(); x.rect(X, 0, 256, 256); x.clip();
    for (let s = 0; s < 3; s++) { const y = 74 + s * 72; if (k === 0) for (let i = 0; i < 17; i++) { const h = 30 + ((i * 7 + s * 3) % 5) * 6; r(H[(i * 3 + s) % 8], X + 6 + i * 15, y - h, 12, h); r('rgba(255,255,255,.16)', X + 6 + i * 15, y - h, 4, h); } else if (k === 1) for (let i = 0; i < 9; i++) { const w = 22; for (let q = 0; q < 3; q++) for (let p = 0; p < 3 - q; p++) { x.fillStyle = ['#e8a030', '#f0d890', '#b85a2a', '#e8dcc0'][(i + s) % 4]; x.beginPath(); x.arc(X + 16 + i * 28 - w / 2 + q * 4 + p * 8 + 6, y - 5 - q * 7, 5, 0, 7); x.fill(); } } else if (k === 2) for (let i = 0; i < 5; i++) { r('#15181c', X + 10 + i * 50, y - 40, 42, 34); r(['#3a7ab0', '#6ab0c8', '#c86a4a', '#88a860'][(i + s) % 4], X + 14 + i * 50, y - 36, 34, 24); r('#8a8f96', X + 24 + i * 50, y - 6, 14, 6); } else for (let i = 0; i < 24; i++) { const h = 26 + ((i * 5 + s) % 4) * 6; r(H[(i * 5 + s * 3) % 8], X + 6 + i * 10.4, y - h, 8, h); }
      r('#8a6a48', X, y, 256, 6); r('rgba(0,0,0,.35)', X, y + 6, 256, 5); } const L = x.createLinearGradient(X, 0, X + 256, 200); L.addColorStop(0.2, 'rgba(255,255,255,0)'); L.addColorStop(0.32, 'rgba(225,240,255,.2)'); L.addColorStop(0.44, 'rgba(255,255,255,0)'); L.addColorStop(0.5, 'rgba(225,240,255,.1)'); L.addColorStop(0.56, 'rgba(255,255,255,0)'); x.fillStyle = L; x.fillRect(X, 0, 256, 256); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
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
    clay: std({ roughness: 0.9 }), lime: std({ roughness: 0.86 }), leaf: std({ roughness: 0.8, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }),
    flag: std({ map: flag, roughness: 0.72 }), rock: std({ map: rock }), tin: std({ map: tin, roughness: 0.6, metalness: 0.15 }),
  };
  // The city. Its walls are one flat sheet each: the windows, the blinds and who is still at work tonight are worked out for every pixel.
  const tar = paint((x, y) => { const n = tile(x, y, 6, 91), f = tile(x, y, 64, 92), c = Math.abs(tile(x, y, 4, 93) - 0.5) < 0.008 ? 0.12 : 0; return grey(0.66 + n * 0.22 + (f - 0.5) * 0.4 - c, 0); }), slab = paint((x, y) => { const b = blockAt(x, y, 4, 4), t = hash2(b.i, b.j, 95), m = Math.min(b.e, b.f) < 1.3 ? 0.22 : 0; return grey(0.76 + t * 0.1 + tile(x, y, 24, 96) * 0.16 - m, 0.02); });
  Object.assign(M, { tar: std({ map: tar, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), cover: std({ roughness: 0.72, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), slab: std({ map: slab, roughness: 0.9 }), paintwork: std({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), grass: std({ map: dust, roughness: 1 }), beam: std({ roughness: 0.5 }), window: std({ roughness: 0.16, metalness: 0.1 }), glass: std({ roughness: 0.14, metalness: 0.3 }), flats: std({ map: plaster, roughness: 0.92 }) });
  { const t = new THREE.CanvasTexture(paintIcons()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; M.board = std({ map: t, alphaTest: 0.5, roughness: 0.55 }); document.fonts?.load('700 100px Inter').then(() => { t.image = paintIcons(); t.needsUpdate = true; }); } M.glass2 = new THREE.MeshStandardMaterial({ color: 0x9ab4c4, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  M.front = std({ map: fronts(), roughness: 0.22, metalness: 0.05 });
  const N = (M.night = { value: 0 }), HASH = 'float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }', city = (m, uv, body) => { m.onBeforeCompile = (s) => { s.uniforms.dusk = N; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv; vP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vC; varying vec3 vP; uniform float dusk; float wGlass; vec3 wLight; ${HASH}`).replace('#include <map_fragment>', body).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.1, wGlass);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.35, wGlass);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += wLight;'); }; m.defines = { ...m.defines, USE_UV: '' }; m.envMapIntensity = 1.2; m.customProgramCacheKey = () => `city ${m === M.glass}`; };
  const LIT = 'vec3 warm = mix(vec3(1.0, 0.72, 0.38), vec3(0.75, 0.88, 1.0), step(0.72, hh(id.yx + 3.7)));', FAR = 'float far = length(fwidth(vC)); float soft = clamp(far * 0.6, 0.012, 0.3);';
  city(M.glass, '', `${FAR} vec2 g = vec2(vC.x / 1.6, vC.y / 3.5), f = fract(g), id = floor(g) + floor((vP.xz + 3.1) / 40.0) * 17.0; float mull = smoothstep(0.03 - soft, 0.03 + soft, f.x) * smoothstep(0.97 + soft, 0.97 - soft, f.x), slab = smoothstep(0.21 - soft, 0.21 + soft, f.y); wGlass = mull * slab; float r = hh(id), blind = step(0.7, r) * step(1.0 - (r - 0.7) * 2.2, f.y); vec3 pane = diffuseColor.rgb * (0.55 + 0.5 * r); pane = mix(pane, vec3(0.42, 0.40, 0.36), blind * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb * 0.5 + 0.05, pane, wGlass); ${LIT} float floorOn = step(0.45, hh(vec2(id.y, floor((vP.x + 3.1) / 40.0) + 2.0))); wLight = warm * wGlass * step(0.55 - 0.25 * floorOn, hh(id + 9.1)) * dusk * (0.35 + 0.5 * r) * (0.55 + 0.45 * f.y);`);
  city(M.flats, '', `${FAR} diffuseColor.rgb *= texture2D(map, vC / 4.0).rgb; vec2 g = vec2(vC.x / 3.0, vC.y / 3.5), f = fract(g), id = floor(g) + floor((vP.xz + 3.1) / 40.0) * 13.0; vec2 a = smoothstep(vec2(0.24, 0.26) - soft, vec2(0.24, 0.26) + soft, f) * smoothstep(vec2(0.76, 0.76) + soft, vec2(0.76, 0.76) - soft, f), b = smoothstep(vec2(0.2, 0.22) - soft, vec2(0.2, 0.22) + soft, f) * smoothstep(vec2(0.8, 0.8) + soft, vec2(0.8, 0.8) - soft, f); float in1 = a.x * a.y, fr = b.x * b.y - in1, r = hh(id), bar = mix(smoothstep(0.006, 0.018, abs(f.x - 0.5)), 1.0, clamp(far * 8.0, 0.0, 1.0)); wGlass = in1 * bar; vec3 cloth = mix(vec3(0.5, 0.2, 0.14), vec3(0.2, 0.36, 0.38), hh(id + 4.4)) * step(0.55, r) * step(0.45, abs(f.x - 0.5) * 2.4); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.22, fr); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.085, 0.095) + cloth * 0.5, in1); diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.24, 0.05, f.y) * step(0.2, f.x) * step(f.x, 0.8) * (1.0 - in1); ${LIT} wLight = warm * in1 * step(0.5, hh(id + 7.7)) * dusk * (0.4 + 0.5 * r) * bar;`);
  for (const [m, day, at] of [[M.beam, 0.25, 1.5], [M.window, 0.02, 0.75], [M.front, 0.05, 0.62]]) { m.customProgramCacheKey = () => `lit ${at}`; const own = m === M.front ? 'diffuseColor.rgb' : 'vColor.rgb'; m.onBeforeCompile = (s) => { s.uniforms.dusk = N; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dusk;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += ${own} * mix(${day.toFixed(2)}, ${at.toFixed(2)}, dusk);`).replace('#include <color_fragment>', m === M.window ? '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(0.06, 0.07, 0.08), diffuseColor.rgb, 0.18 + 0.4 * dusk);' : '#include <color_fragment>'); }; }
  // Under a street lamp the road itself is lit: far too many lamps for real ones.
  M.pool = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { dusk: N }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vC; varying float vD; void main(){ vC = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec2 vC; varying float vD; uniform float dusk; void main(){ float r = length(vC * 2.0 - 1.0), a = max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(1.0, 0.66, 0.34) * a * a * 0.34 * dusk * exp(-vD * vD * 0.00006), 1.0); }' });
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
        vec3 d = reflect(-v, n), sum = vec3(0.0); if (!under) { d.y = abs(d.y) + 0.02; d = normalize(d); float s = 0.7; for (int i = 0; i < 9; i++) { sum += lampAt(vW + d * s) * min(1.0, 0.35 + s * 0.06); s *= 1.55; } sum *= 0.2; float grey = dot(sum, vec3(0.3, 0.6, 0.1)); sum = max(vec3(0.0), mix(vec3(grey), sum, 1.9)) * vec3(0.72, 1.0, 0.94); sum /= 1.0 + 4.0 * max(sum.r, max(sum.g, sum.b)); }
        vec3 here = lampAt(vW + vec3(0.0, 0.9, 0.0)); here /= 1.0 + 0.9 * max(here.r, max(here.g, here.b)); vec3 body = vec3(0.010, 0.045, 0.045) + here * vec3(0.05, 0.13, 0.11); vec3 c = under ? vec3(0.05, 0.30, 0.27) + here * 0.35 : mix(body, sum + body * 0.4, clamp(fr * 1.6 + 0.10, 0.0, 1.0));
        gl_FragColor = vec4(c, under ? 0.5 : mix(0.98, 0.7, pow(look, 1.3)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(air, gl_FragColor.rgb, exp(-far * far * 0.00009)); }` });
  // The soft glow round every flame.
  M.halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tall: { value: 720 }, time: u.time },
    vertexShader: 'attribute vec4 tint; attribute float size; uniform float tall, time; varying vec3 vC; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); float d = -m.z, f = 0.93 + 0.07 * sin(time * (5.0 + fract(position.x) * 4.0) + position.z * 7.0); vC = tint.rgb * tint.a * f * exp(-d * d * 0.00012) * smoothstep(0.4, 2.0, d); gl_Position = projectionMatrix * m; gl_Position.z -= 0.0006 * gl_Position.w; gl_PointSize = min(size * tall * projectionMatrix[1][1] * 0.5 / max(d, 0.1), 700.0); }',
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (a * a * 0.55 + a * a * a * a * 0.9), 1.0); }' });
  // A floor of coloured squares that change on the beat. on: whether the club is open.
  M.disco = std({ roughness: 0.25, color: 0x2a2a32 }); const T = (M.disco.userData.u = { beat: { value: 0 }, on: { value: 0 } }); M.disco.customProgramCacheKey = () => 'disco'; M.disco.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: T.beat, discoOn: T.on }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform float beat, discoOn; float dh(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec2 id = floor(vC), f = fract(vC); float e = smoothstep(0.02, 0.07, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y))), h = dh(vec3(id, floor(beat))); vec3 c = 0.5 + 0.5 * cos(6.283 * (h + vec3(0.0, 0.33, 0.67))); totalEmissiveRadiance += c * vColor.rgb * e * step(0.28, dh(vec3(id.yx, floor(beat) + 3.0))) * mix(0.06, 1.1 * (1.0 - 0.5 * fract(beat)), discoOn); }'); };
  for (const m of Object.values(M)) if (m.isMaterial && m !== M.water) lamplit(m);
  for (const [k, m] of Object.entries(M)) m.name = k;
  return M;
}
