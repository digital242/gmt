// What the lens adds after the world has been drawn: shade where things meet, sun streaming past roofs, a glow round lamps
// and brass, and the colour of the film. One picture in, one picture out; the lowest quality setting skips it altogether.
import * as THREE from 'three';
import { clamp, smooth } from '../core/math.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false });
const DEPTH = 'uniform highp sampler2D depth; uniform vec2 nf; uniform vec2 lens; float far(vec2 q){ return nf.x * nf.y / (nf.y - texture2D(depth, q).x * (nf.y - nf.x)); } vec3 spot(vec2 q){ float z = far(q); return vec3((q * 2.0 - 1.0) * lens * z, -z); }\n';

export class Lens {
  constructor(renderer) {
    this.renderer = renderer; this.on = true; this.w = this.h = 0;
    // The world is drawn exactly as it would be on the screen, tone mapped and in screen colours, only into a picture first.
    const T = (o) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o });
    this.shot = T({ depthBuffer: true, samples: 4 }); this.shot.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.shot.isXRRenderTarget = true; this.shot.texture.colorSpace = THREE.SRGBColorSpace; this.shot.texture.internalFormat = 'RGBA8'; this.shot.texture.generateMipmaps = false;
    [this.half, this.glow, this.spare, this.wide, this.spare2] = Array.from({ length: 5 }, () => T());
    const v = (value) => ({ value }), shot = v(this.shot.texture), depth = v(this.shot.depthTexture); this.nf = v(new THREE.Vector2()); this.lens = v(new THREE.Vector2()); this.px = v(new THREE.Vector2()); this.sun = v(new THREE.Vector3()); this.beam = v(new THREE.Color());
    this.shade = pass({ depth, nf: this.nf, lens: this.lens, sun: this.sun, px: this.px }, `varying vec2 vUv; uniform vec3 sun; uniform vec2 px; ${DEPTH}
      float grain(vec2 q){ return fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715)))); }
      void main(){ vec3 p = spot(vUv); float g = grain(gl_FragCoord.xy), ao = 0.0;
        if (-p.z < 60.0) { vec3 a = spot(vUv + vec2(px.x, 0.0)) - p, b = p - spot(vUv - vec2(px.x, 0.0)), c = spot(vUv + vec2(0.0, px.y)) - p, d = p - spot(vUv - vec2(0.0, px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
          float R = 0.55 + 0.012 * -p.z; vec2 r = min(vec2(0.16), R / (-p.z) / lens * 0.5);
          for (int i = 0; i < TAPS; i++) { float k = (float(i) + 0.5 + (g - 0.5) * 0.6) / float(TAPS), t = (float(i) + g) * 2.39996; vec3 e = spot(vUv + vec2(cos(t), sin(t)) * r * k) - p; float l2 = dot(e, e); ao += max(0.0, dot(e, n) - 0.012 * -p.z * 0.2 - 0.02) / (l2 + 0.03) * smoothstep(R * R * 1.6, R * R * 0.3, l2); }
          ao = clamp(ao / float(TAPS) * 0.62, 0.0, 1.0) * smoothstep(60.0, 28.0, -p.z); }
        float ray = 0.0; if (sun.z > 0.0) { vec2 s = (sun.xy - vUv) * 0.62; float w = 1.0, all = 0.0; for (int i = 0; i < RAYS; i++) { vec2 q = vUv + s * (float(i) + g) / float(RAYS); float open = step(400.0, far(q)) * step(0.0, q.y) * step(q.y, 1.0) * step(0.0, q.x) * step(q.x, 1.0); vec2 o = (q - sun.xy) * vec2(lens.x / lens.y, 1.0); ray += open * w * exp(-dot(o, o) * 5.0); all += w; w *= 0.93; } ray = ray / all * sun.z; }
        gl_FragColor = vec4(1.0 - ao, ray, min(1.0, -p.z / 120.0), 1.0); }`, { TAPS: 10, RAYS: 14 });
    this.bright = pass({ shot, px: this.px }, `varying vec2 vUv; uniform sampler2D shot; uniform vec2 px; vec3 hot(vec2 q){ vec3 c = min(texture2D(shot, q).rgb, 1.0); c *= c; float m = max(c.r, max(c.g, c.b)); return c * smoothstep(0.5, 0.95, m); }
      void main(){ gl_FragColor = vec4((hot(vUv + px * vec2(-1.0, -1.0)) + hot(vUv + px * vec2(1.0, -1.0)) + hot(vUv + px * vec2(-1.0, 1.0)) + hot(vUv + px)) * 0.25, 1.0); }`);
    this.blur = pass({ from: v(null), step1: v(new THREE.Vector2()) }, 'varying vec2 vUv; uniform sampler2D from; uniform vec2 step1; void main(){ vec3 c = texture2D(from, vUv).rgb * 0.227; c += (texture2D(from, vUv + step1 * 1.385).rgb + texture2D(from, vUv - step1 * 1.385).rgb) * 0.316; c += (texture2D(from, vUv + step1 * 3.231).rgb + texture2D(from, vUv - step1 * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
    this.film = pass({ shot, depth, nf: this.nf, lens: this.lens, half1: v(this.half.texture), glow: v(this.glow.texture), wide: v(this.wide.texture), px: this.px, beam: this.beam, cave: v(0), time: v(0), sunV: (this.sunV = v(new THREE.Vector3())), air: (this.air = v(new THREE.Color())), night: v(0) }, `varying vec2 vUv; uniform sampler2D shot, half1, glow, wide; uniform vec2 px; uniform vec3 beam; uniform float cave, time, night; uniform vec3 sunV, air; ${DEPTH}
      void main(){ vec3 c = texture2D(shot, vUv).rgb; vec2 t1 = px * 0.5; vec3 around = (texture2D(shot, vUv + vec2(t1.x, 0.0)).rgb + texture2D(shot, vUv - vec2(t1.x, 0.0)).rgb + texture2D(shot, vUv + vec2(0.0, t1.y)).rgb + texture2D(shot, vUv - vec2(0.0, t1.y)).rgb) * 0.25; c = clamp(c + clamp((c - around) * 0.55, -0.07, 0.07), 0.0, 1.0); float z = min(1.0, far(vUv) / 120.0), w = 0.0; vec2 s = vec2(0.0);
        for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { vec4 h = texture2D(half1, vUv + (vec2(x, y) - 0.5) * px); float k = exp(-abs(h.z - z) * 900.0 / (1.0 + z * 40.0)) + 1e-4; s += h.xy * k; w += k; } s /= w;
        float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(vec3(1.0), mix(vec3(s.x), vec3(pow(s.x, 0.8), s.x, pow(s.x, 1.08)), 0.6), mix(1.0, 0.45, smoothstep(0.55, 0.95, l))); // shade is warm where stone lights stone, and weakest in full sun
        { float zz = far(vUv); if (zz < 700.0) { vec3 ray = normalize(vec3((vUv * 2.0 - 1.0) * lens, -1.0)); float mu = max(0.0, dot(ray, sunV)); vec3 haze1 = air * (0.05 + 0.7 * pow(mu, 5.0) + 0.55 * pow(mu, 30.0)) * (1.0 - exp(-zz * 0.0062)); c = 1.0 - (1.0 - c) * (1.0 - min(haze1, 0.8)); } } /* the air itself, lit by the sun */
        vec3 g = texture2D(glow, vUv).rgb * 0.5 + texture2D(wide, vUv).rgb * 0.75; g = sqrt(g * mix(mix(0.17, 0.34, night), 0.42, cave)) * 0.62 + beam * s.y; c = 1.0 - (1.0 - c) * (1.0 - min(g, 0.95));
        l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); c *= mix(mix(vec3(0.965, 1.0, 1.045), vec3(1.03, 1.0, 0.955), smoothstep(0.12, 0.72, l)), vec3(1.0), cave); c = mix(vec3(l), c, 1.15); c += 0.024 * (1.0 - c) * (1.0 - cave);
        vec2 e = (vUv - 0.5) * vec2(1.0, 0.86); c *= 1.0 - 0.3 * smoothstep(0.3, 1.15, dot(e, e) * 2.4); c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
        gl_FragColor = vec4(c, 1.0); }`);
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.film); this.sheet.frustumCulled = false; this.eye = new THREE.Camera(); this.at = new THREE.Vector3(); this.look = new THREE.Vector3();
  }
  /** taps: how finely the shade is felt out; 0 turns the lens off. */
  set(taps) { this.on = taps > 0; if (this.on && this.shade.defines.TAPS !== taps) { this.shade.defines.TAPS = taps; this.shade.needsUpdate = true; } if (!this.on && this.w) { for (const t of [this.shot, this.half, this.glow, this.spare, this.wide, this.spare2]) t.dispose(); this.w = 0; } }
  #fit() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); if (s.x === this.w && s.y === this.h) return; this.w = s.x; this.h = s.y; const at = (t, k) => t.setSize(Math.max(2, Math.round(s.x / k)), Math.max(2, Math.round(s.y / k)));
    at(this.shot, 1); at(this.half, 2); for (const t of [this.glow, this.spare]) at(t, 4); for (const t of [this.wide, this.spare2]) at(t, 12);
  }
  #run(mat, to) { this.sheet.material = mat; this.renderer.setRenderTarget(to); this.renderer.render(this.sheet, this.eye); }
  #soften(from, mid, to, k = 1) { const u = this.blur.uniforms; u.from.value = from.texture; u.step1.value.set(k / mid.width, 0); this.#run(this.blur, mid); u.from.value = mid.texture; u.step1.value.set(0, k / to.height); this.#run(this.blur, to); }

  /** What has not moved need not be worked out again, and nobody is drawn who is too far away to be seen. */
  #ready(scene, camera) { scene.matrixWorldAutoUpdate = false; if (camera.parent === null && camera.matrixWorldAutoUpdate) camera.updateMatrixWorld(); const p = camera.position; this.hid = []; for (const o of scene.children) { if (!o.visible) continue; const u = o.userData; if (u.still) { if (!u.set) { o.updateMatrixWorld(true); u.set = true; } continue; } if (u.person && (Math.abs(o.position.x - p.x) > 120 || Math.abs(o.position.z - p.z) > 120 || Math.abs(o.position.y - p.y) > 160)) { o.visible = false; this.hid.push(o); continue; } o.updateMatrixWorld(); } }
  draw(scene, camera, sky) {
    this.#ready(scene, camera); this.beat = ((this.beat ?? 0) + 1) % 2; const S = this.renderer.shadowMap, was = S.autoUpdate; if (was && this.calm && this.beat) S.autoUpdate = false; this.#draw(scene, camera, sky); S.autoUpdate = was; for (const o of this.hid) o.visible = true; scene.matrixWorldAutoUpdate = true;
  }
  #draw(scene, camera, sky) {
    const r = this.renderer; if (!this.on) { r.setRenderTarget(null); r.render(scene, camera); return; }
    this.#fit(); r.setRenderTarget(this.shot); r.render(scene, camera); const auto = r.shadowMap.autoUpdate, tidy = r.autoClear, info = r.info.autoReset; r.shadowMap.autoUpdate = false; r.autoClear = false; r.info.autoReset = false;
    const tall = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom; this.nf.value.set(camera.near, camera.far); this.lens.value.set(tall * camera.aspect, tall);
    this.at.copy(camera.position).addScaledVector(sky.dir, 500).project(camera); camera.getWorldDirection(this.look); const facing = this.look.dot(sky.dir), out = Math.max(Math.abs(this.at.x), Math.abs(this.at.y));
    const day = (1 - sky.cave) * (1 - sky.night) * (sky.under ? 0 : 1); this.sun.value.set(this.at.x * 0.5 + 0.5, this.at.y * 0.5 + 0.5, facing > 0 ? day * smooth(2.1, 1.0, out) : 0); this.beam.value.copy(sky.sun.color).multiplyScalar(0.62); this.sunV.value.copy(sky.dir).transformDirection(camera.matrixWorldInverse); this.air.value.copy(sky.sun.color).multiplyScalar(0.3 * day * (1 - 0.8 * (sky.rain ?? 0))); this.film.uniforms.night.value = sky.night * (1 - sky.cave);
    this.px.value.set(1 / this.half.width, 1 / this.half.height); this.#run(this.shade, this.half);
    this.px.value.set(1 / this.w, 1 / this.h); this.#run(this.bright, this.glow); this.#soften(this.glow, this.spare, this.glow); this.#soften(this.glow, this.spare2, this.wide, 1.2); this.#soften(this.wide, this.spare2, this.wide, 1.6);
    this.px.value.set(1 / this.half.width, 1 / this.half.height); this.film.uniforms.cave.value = clamp(sky.cave, 0, 1); this.film.uniforms.time.value = (performance.now() * 0.06) % 61; this.#run(this.film, null);
    r.shadowMap.autoUpdate = auto; r.autoClear = tidy; r.info.autoReset = info;
  }
}
