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
    [this.half, this.glow, this.spare, this.wide, this.spare2, this.back] = Array.from({ length: 6 }, () => T());
    const v = (value) => ({ value }), shot = v(this.shot.texture), depth = v(this.shot.depthTexture); this.nf = v(new THREE.Vector2()); this.lens = v(new THREE.Vector2()); this.px = v(new THREE.Vector2()); this.sun = v(new THREE.Vector3()); this.beam = v(new THREE.Color());
    this.shade = pass({ depth, nf: this.nf, lens: this.lens, sun: this.sun, px: this.px }, `varying vec2 vUv; uniform vec3 sun; uniform vec2 px; ${DEPTH}
      float grain(vec2 q){ return fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715)))); }
      void main(){ vec3 p = spot(vUv); float g = grain(gl_FragCoord.xy), ao = 0.0;
        if (-p.z < 60.0) { vec3 a = spot(vUv + vec2(px.x, 0.0)) - p, b = p - spot(vUv - vec2(px.x, 0.0)), c = spot(vUv + vec2(0.0, px.y)) - p, d = p - spot(vUv - vec2(0.0, px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
          float R = 0.55 + 0.012 * -p.z; vec2 r = min(vec2(0.16), R / (-p.z) / lens * 0.5);
          for (int i = 0; i < TAPS; i++) { float k = (float(i) + 0.5 + (g - 0.5) * 0.6) / float(TAPS), t = (float(i) + g) * 2.39996; vec3 e = spot(vUv + vec2(cos(t), sin(t)) * r * k) - p; float l2 = dot(e, e); ao += max(0.0, dot(e, n) - 0.012 * -p.z * 0.2 - 0.02) / (l2 + 0.03) * smoothstep(R * R * 1.6, R * R * 0.3, l2); }
          ao = clamp(ao / float(TAPS) * 0.62, 0.0, 1.0) * smoothstep(60.0, 28.0, -p.z); }
        float ray = 0.0; if (sun.z > 0.0) { vec2 s = (sun.xy - vUv) * 0.62; float w = 1.0, all = 0.0; for (int i = 0; i < RAYS; i++) { vec2 q = vUv + s * (float(i) + g) / float(RAYS); float open = step(400.0, far(q)) * step(0.0, q.y) * step(q.y, 1.0) * step(0.0, q.x) * step(q.x, 1.0); vec2 o = (q - sun.xy) * vec2(lens.x / lens.y, 1.0); ray += open * w * exp(-dot(o, o) * 5.0); all += w; w *= 0.93; } ray = ray / all * sun.z; }
        gl_FragColor = vec4(1.0 - ao, ray, min(1.0, -p.z / 120.0), 1.0); }`, { TAPS: 10, RAYS: 20 });
    // What stands above a wet road or the water, seen again in it: a ray is followed from the surface through the picture until it goes behind something.
    this.upV = v(new THREE.Vector3(0, 1, 0)); this.right = v(new THREE.Vector3(1, 0, 0)); this.eyeAt = v(new THREE.Vector3()); this.invV = v(new THREE.Matrix4());
    this.mirror = pass({ shot, depth, nf: this.nf, lens: this.lens, upV: this.upV, invV: this.invV, time: v(0) }, `varying vec2 vUv; uniform sampler2D shot; uniform vec3 upV; uniform mat4 invV; uniform float time; ${DEPTH}
      vec2 toUv(vec3 p){ return p.xy / (lens * -p.z) * 0.5 + 0.5; }
      void main(){ float R = 1.0 - texture2D(shot, vUv).a; if (R < 0.04) { gl_FragColor = vec4(0.0); return; } vec3 p = spot(vUv); if (-p.z > 130.0) { gl_FragColor = vec4(0.0); return; }
        vec3 w = (invV * vec4(p, 1.0)).xyz; float a = 0.010 + 0.016 * smoothstep(0.5, 0.62, R); vec3 wn = vec3(sin(w.x * 2.1 + time * 1.7) + sin(w.z * 3.3 - time * 1.3 + w.x), 0.0, sin(w.z * 2.4 + time * 1.5) + sin(w.x * 3.7 + time * 1.1 - w.z)) * a; vec3 n = normalize(upV + (transpose(mat3(invV)) * wn)), e = normalize(p), d = reflect(e, n); float fres = 0.10 + 0.90 * pow(1.0 - max(0.0, dot(-e, n)), 3.0);
        float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t = 0.12, step1 = 0.16 + -p.z * 0.012; vec3 q = p; float hit = 0.0; vec2 uv = vUv;
        for (int i = 0; i < 30; i++) { t += step1 * (i == 0 ? g : 1.0); q = p + d * t; if (q.z > -nf.x) break; uv = toUv(q); if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break; float z = far(uv), over = -q.z - z; if (over > 0.0 && over < step1 * 1.7 + 0.25) { float lo = t - step1, hi = t; for (int k = 0; k < 5; k++) { float m = (lo + hi) * 0.5; q = p + d * m; uv = toUv(q); if (-q.z > far(uv)) hi = m; else lo = m; } hit = 1.0; break; } step1 *= 1.13; }
        if (hit > 0.0 && far(uv) > nf.y * 0.45) hit = 0.0; vec2 b = smoothstep(vec2(0.0), vec2(0.09), uv) * smoothstep(vec2(1.0), vec2(0.91), uv); gl_FragColor = vec4(texture2D(shot, uv).rgb, hit * b.x * b.y * min(1.0, R * 1.15) * fres * smoothstep(130.0, 70.0, -p.z)); }`);
    this.bright = pass({ shot, px: this.px }, `varying vec2 vUv; uniform sampler2D shot; uniform vec2 px; vec3 hot(vec2 q){ vec3 c = min(texture2D(shot, q).rgb, 1.0); c *= c; float m = max(c.r, max(c.g, c.b)); return c * smoothstep(0.5, 0.95, m); }
      void main(){ gl_FragColor = vec4((hot(vUv + px * vec2(-1.0, -1.0)) + hot(vUv + px * vec2(1.0, -1.0)) + hot(vUv + px * vec2(-1.0, 1.0)) + hot(vUv + px)) * 0.25, 1.0); }`);
    this.blur = pass({ from: v(null), step1: v(new THREE.Vector2()) }, 'varying vec2 vUv; uniform sampler2D from; uniform vec2 step1; void main(){ vec3 c = texture2D(from, vUv).rgb * 0.227; c += (texture2D(from, vUv + step1 * 1.385).rgb + texture2D(from, vUv - step1 * 1.385).rgb) * 0.316; c += (texture2D(from, vUv + step1 * 3.231).rgb + texture2D(from, vUv - step1 * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }');
    this.film = pass({ shot, depth, nf: this.nf, lens: this.lens, half1: v(this.half.texture), glow: v(this.glow.texture), wide: v(this.wide.texture), px: this.px, beam: this.beam, cave: v(0), time: v(0), sunV: (this.sunV = v(new THREE.Vector3())), air: (this.air = v(new THREE.Color())), night: v(0), back: v(this.back.texture), mirrorOn: v(0), was: v(new THREE.Matrix4()), blur1: v(0), fast: v(0), keep: v(6), upV: this.upV, eyeY: v(0), mist: v(new THREE.Vector4()), mistC: v(new THREE.Color()) }, `varying vec2 vUv; uniform sampler2D shot, half1, glow, wide, back; uniform float mirrorOn, blur1, fast, keep, eyeY; uniform mat4 was; uniform vec3 upV, mistC; uniform vec4 mist; uniform vec2 px; uniform vec3 beam; uniform float cave, time, night; uniform vec3 sunV, air; ${DEPTH}
      vec3 seen(vec2 q){ vec3 c = texture2D(shot, q).rgb; if (mirrorOn > 0.5) { vec4 m = texture2D(back, q); c = mix(c, m.rgb, m.a); } return c; }
      void main(){ vec3 c = seen(vUv); float z0 = far(vUv); vec2 t1 = px * 0.5; vec3 around = (texture2D(shot, vUv + vec2(t1.x, 0.0)).rgb + texture2D(shot, vUv - vec2(t1.x, 0.0)).rgb + texture2D(shot, vUv + vec2(0.0, t1.y)).rgb + texture2D(shot, vUv - vec2(0.0, t1.y)).rgb) * 0.25; c = clamp(c + clamp((c - around) * 0.55, -0.07, 0.07), 0.0, 1.0); if (blur1 > 0.0) { vec4 o = was * vec4(spot(vUv), 1.0); vec2 v = (vUv - (o.xy / o.w * 0.5 + 0.5)) * blur1; float l = length(v); v *= min(1.0, (0.045 + 0.055 * fast) / max(l, 1e-5)) * smoothstep(keep, keep + 3.0, z0) * mix(1.0, smoothstep(0.05, 0.42, length((vUv - vec2(0.5, 0.56)) * vec2(1.0, 0.8))), fast * 0.8); /* where he is going stays clear; the world streams past at the sides */ if (length(v) > 0.0012) { float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), n = 1.0; for (int i = 0; i < 7; i++) { vec2 q = vUv + v * ((float(i) + j) / 7.0 - 0.5); float k = step(keep, far(q)); c += seen(q) * k; n += k; } c /= n; } } /* what the eye swept over while the shutter was open; he and what he rides stay sharp */
        float z = min(1.0, z0 / 120.0), w = 0.0; vec2 s = vec2(0.0);
        for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { vec4 h = texture2D(half1, vUv + (vec2(x, y) - 0.5) * px); float k = exp(-abs(h.z - z) * 900.0 / (1.0 + z * 40.0)) + 1e-4; s += h.xy * k; w += k; } s /= w;
        float l = dot(c, vec3(0.3, 0.59, 0.11)); c *= mix(vec3(1.0), mix(vec3(s.x), vec3(pow(s.x, 0.8), s.x, pow(s.x, 1.08)), 0.6), mix(1.0, 0.45, smoothstep(0.55, 0.95, l))); // shade is warm where stone lights stone, and weakest in full sun
        if (mist.x > 0.0) { vec3 q = normalize(vec3((vUv * 2.0 - 1.0) * lens, -1.0)); float len = min(z0 * length(vec3((vUv * 2.0 - 1.0) * lens, 1.0)), 620.0), rise = dot(q, upV) * mist.y, k = rise * len, much = mist.x * exp(-(eyeY - mist.z) * mist.y) * (abs(k) > 1e-3 ? (1.0 - exp(-k)) / rise : len); c = mix(c, mistC + air * 0.55 * pow(max(0.0, dot(q, sunV)), 6.0), (1.0 - exp(-min(much, 8.0))) * mist.w); } /* mist that lies in the low places, thick at the ankles and gone at the roofs */
        { float zz = z0; if (zz < 700.0) { vec3 ray = normalize(vec3((vUv * 2.0 - 1.0) * lens, -1.0)); float mu = max(0.0, dot(ray, sunV)); vec3 haze1 = air * (0.05 + 0.7 * pow(mu, 5.0) + 0.55 * pow(mu, 30.0)) * (1.0 - exp(-zz * 0.0062)); c = 1.0 - (1.0 - c) * (1.0 - min(haze1, 0.8)); } } /* the air itself, lit by the sun */
        vec3 g = texture2D(glow, vUv).rgb * 0.5 + texture2D(wide, vUv).rgb * 0.75; g = sqrt(g * mix(mix(0.17, 0.34, night), 0.42, cave)) * 0.62 + beam * s.y; c = 1.0 - (1.0 - c) * (1.0 - min(g, 0.95));
        l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); c *= mix(mix(vec3(0.965, 1.0, 1.045), vec3(1.03, 1.0, 0.955), smoothstep(0.12, 0.72, l)), vec3(1.0), cave); c = mix(vec3(l), c, 1.15); c += 0.024 * (1.0 - c) * (1.0 - cave);
        vec2 e = (vUv - 0.5) * vec2(1.0, 0.86); c *= 1.0 - 0.3 * smoothstep(0.3, 1.15, dot(e, e) * 2.4); c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
        gl_FragColor = vec4(c, 1.0); }`);
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.film); this.sheet.frustumCulled = false; this.eye = new THREE.Camera(); this.at = new THREE.Vector3(); this.look = new THREE.Vector3();
  }
  /** taps: how finely the shade is felt out; 0 turns the lens off. */
  set(taps, more = {}) { this.more = { mirror: false, blur: false, ...more }; this.on = taps > 0; if (this.on && this.shade.defines.TAPS !== taps) { this.shade.defines.TAPS = taps; this.shade.needsUpdate = true; } if (!this.on && this.w) { for (const t of [this.shot, this.half, this.glow, this.spare, this.wide, this.spare2, this.back]) t.dispose(); this.w = 0; } }
  #fit() {
    const s = this.renderer.getDrawingBufferSize(new THREE.Vector2()); if (s.x === this.w && s.y === this.h) return; this.w = s.x; this.h = s.y; const at = (t, k) => t.setSize(Math.max(2, Math.round(s.x / k)), Math.max(2, Math.round(s.y / k)));
    at(this.shot, 1); at(this.half, 2); at(this.back, 2); for (const t of [this.glow, this.spare]) at(t, 4); for (const t of [this.wide, this.spare2]) at(t, 12);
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
    const day = (1 - sky.cave) * (1 - sky.night) * (sky.under ? 0 : 1); this.sun.value.set(this.at.x * 0.5 + 0.5, this.at.y * 0.5 + 0.5, facing > 0 ? day * smooth(2.1, 1.0, out) : 0); this.beam.value.copy(sky.sun.color).multiplyScalar(0.8); this.sunV.value.copy(sky.dir).transformDirection(camera.matrixWorldInverse); this.air.value.copy(sky.sun.color).multiplyScalar(0.3 * day * (1 - 0.8 * (sky.rain ?? 0))); this.film.uniforms.night.value = sky.night * (1 - sky.cave);
    const F = this.film.uniforms, inv = camera.matrixWorld; this.upV.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); this.invV.value.copy(inv); F.eyeY.value = camera.position.y;
    // The mirror is only worked out when there is something to be seen in it.
    const wet = this.more.mirror && sky.cave < 0.5 && !sky.under && (this.wet > 0.05 || this.water); F.mirrorOn.value = wet ? 1 : 0; if (wet) { this.mirror.uniforms.time.value = (performance.now() * 0.001) % 600; this.#run(this.mirror, this.back); }
    // How the world has moved across the picture since the last one. A cut is not a movement.
    this.view ??= new THREE.Matrix4(); this.step ??= new THREE.Matrix4(); this.last ??= new THREE.Vector3(); const now = performance.now(), gap = Math.min(80, now - (this.then ?? now)); this.then = now; this.step.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const leap = this.last.distanceTo(camera.position); F.was.value.multiplyMatrices(this.view, inv); F.blur1.value = this.more.blur && this.warm && leap < 6 && gap > 0 ? Math.min(1, 9 / Math.max(8, gap)) * (0.55 + 1.75 * (this.fast ?? 0)) : 0; F.fast.value = this.fast ?? 0; F.keep.value = this.keep ?? 6; this.view.copy(this.step); this.last.copy(camera.position); this.warm = true;
    // Mist: at dawn and dusk, after rain, in the woods and by the water; hardly any at noon in the town.
    { const m = ((sky.t % 2) + 2) % 2, dawn = Math.max(smooth(0.24, 0.02, m), smooth(1.86, 2, m)), eve = smooth(0.86, 1.0, m) * smooth(1.3, 1.02, m), wild = sky.away ?? 0, k = (0.0022 + 0.017 * dawn + 0.007 * eve + 0.0045 * sky.night + 0.011 * (sky.rain ?? 0)) * (0.55 + 0.75 * wild) * (1 - sky.cave) * (sky.under ? 0 : 1); F.mist.value.set(k, 0.16, sky.low ?? 0, 0.9); F.mistC.value.copy(sky.u.dark.value).lerp(this.white ??= new THREE.Color(1, 1, 1), 0.07 * (1 - sky.night)); }
    this.px.value.set(1 / this.half.width, 1 / this.half.height); this.#run(this.shade, this.half);
    this.px.value.set(1 / this.w, 1 / this.h); this.#run(this.bright, this.glow); this.#soften(this.glow, this.spare, this.glow); this.#soften(this.glow, this.spare2, this.wide, 1.2); this.#soften(this.wide, this.spare2, this.wide, 1.6);
    this.px.value.set(1 / this.half.width, 1 / this.half.height); this.film.uniforms.cave.value = clamp(sky.cave, 0, 1); this.film.uniforms.time.value = (performance.now() * 0.06) % 61; this.#run(this.film, null);
    r.shadowMap.autoUpdate = auto; r.autoClear = tidy; r.info.autoReset = info;
  }
}
