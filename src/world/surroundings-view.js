// The surroundings, moving: steam off the neon street vents, mist in the folds of the
// pass, exhaust haze in the tunnel, a dust devil on the desert road, gulls over the port,
// floodlight glow over the circuit — and what the car stirs up as it passes. Everything is
// a fixed pool of sprites made once and reused; nothing is allocated per frame. The static
// half of the pass is surroundings-build.js, streamed with the chunks.
import * as THREE from 'three';
import { ITEMS, PLACES } from './surroundings-plan.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();

function softTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.5, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class Surroundings {
  constructor(scene, materials, puffs) {
    this.scene = scene; this.mats = materials; this.puffs = puffs;
    this.k = 1; this.t = 0; this.sprayAt = 0; this.near = null;
    const map = softTexture();
    this.anchors = [];
    const add = (kind, x, y, z, o) => {
      const mat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: o.color, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
      const o3 = new THREE.Sprite(mat);
      o3.position.set(x, y, z); o3.visible = false; o3.renderOrder = 4; scene.add(o3);
      this.anchors.push({ kind, o: o3, x, y, z, seed: o.seed ?? this.anchors.length, size: o.size, alpha: o.alpha, place: o.place });
    };
    for (const q of ITEMS) {
      if (q.kind === 'vent') add('steam', q.x, q.y + 0.4, q.z, { color: 0xdfe8ee, size: 2.6, alpha: 0.34, seed: q.seed, place: q.place });
      else if (q.kind === 'mist') add('mist', q.x, q.y + 3.5, q.z, { color: 0xdfe6ea, size: 46, alpha: 0.16, seed: q.seed, place: q.place });
      else if (q.kind === 'neonSign') add('neon', q.x, q.y + 3.7, q.z, { color: q.hue, size: 7.5, alpha: 0.5, add: true, seed: q.seed, place: q.place });
      else if (q.kind === 'guide' && q.off > 0) add('guide', q.x, q.y + 0.7, q.z, { color: 0xffa63a, size: 2.2, alpha: 0.4, add: true, seed: q.seed, place: q.place });
      else if (q.kind === 'flood') add('flood', q.x, q.y + 17, q.z, { color: 0xfff0d0, size: 15, alpha: 0.42, add: true, seed: q.seed, place: q.place });
      else if (q.kind === 'gantryGlow') add('flood', q.x, q.y + 0.6, q.z, { color: 0xffd9a0, size: 13, alpha: 0.5, add: true, seed: 3, place: q.place });
      else if (q.kind === 'foam') add('foam', q.x, q.y + 0.25, q.z, { color: 0xe8f4f2, size: 7, alpha: 0.2, seed: q.seed, place: q.place });
    }
    // The dust devil: a short stack of sprites that turns round its own foot.
    const devil = ITEMS.find((q) => q.kind === 'devil');
    if (devil) for (let i = 0; i < 7; i++) add('devil', devil.x, devil.y + 1 + i * 1.7, devil.z, { color: 0xd8b98a, size: 2 + i * 1.15, alpha: 0.3 - i * 0.03, seed: i, place: 'desert' });
    this.devilAt = devil ? { x: devil.x, z: devil.z } : null;
    // Gulls: one instanced pair of wings each, flapped by hand.
    const wing = new THREE.BufferGeometry();
    wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.32, -1.15, 0.16, -0.18, -0.12, 0, -0.3, 0, 0, 0.32, 0.12, 0, -0.3, 1.15, 0.16, -0.18], 3));
    wing.computeVertexNormals();
    this.gulls = ITEMS.filter((q) => q.kind === 'gull');
    this.flock = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: 0xe8ecec, side: THREE.DoubleSide }), Math.max(1, this.gulls.length));
    this.flock.frustumCulled = false; this.flock.visible = false; scene.add(this.flock);
  }

  /** How much of the moving layer there is. 0 is off (phone). */
  set(k) {
    this.k = k;
    if (!k) { for (const a of this.anchors) a.o.visible = false; this.flock.visible = false; }
  }

  update(dt, eye, who, ctx = {}) {
    if (!this.k || !ctx.above) { if (this.near) { this.near = null; for (const a of this.anchors) a.o.visible = false; this.flock.visible = false; } return; }
    this.t += dt;
    const night = ctx.night ?? 0, wet = ctx.wet ?? 0, speed = ctx.speed ?? 0;
    // Which of the six places are we in? Only its anchors are even considered.
    // The tunnel stands inside the pass and the port beside the circuit, so the
    // smallest place that contains you wins; otherwise the nearest by reach.
    let near = null, nd = 1e9;
    for (const p of PLACES) { const d = Math.hypot(who.x - p.x, who.z - p.z); const score = d < p.r ? p.r : 10000 + d / p.r; if (score < nd) { nd = score; near = p; } }
    this.near = nd < 10000 || nd < 10000 + 1.4 ? near : null;
    // Thin the anchors evenly by seed, so a lower setting dims every place alike
    // instead of switching off whichever end of the lap came last in the list.
    const keep = (a) => (((Math.abs(a.seed) * 2654435761) >>> 0) % 100) / 100 < this.k;
    for (const a of this.anchors) {
      const d = Math.hypot(eye.x - a.x, eye.z - a.z);
      const on = this.near && a.place === this.near.id && d < 190 && keep(a);
      a.o.visible = !!on;
      if (!on) continue;
      const t = this.t, s = a.seed;
      let alpha = a.alpha, size = a.size;
      if (a.kind === 'steam') {
        const u = (t * 0.14 + (s % 7) / 7) % 1;
        a.o.position.set(a.x + Math.sin(t * 0.7 + s) * 0.5 + u * 1.6, a.y + u * 4.6, a.z + u * 0.8);
        size = a.size * (0.55 + u * 1.5); alpha = a.alpha * Math.sin(u * Math.PI) * (0.55 + wet * 0.7 + night * 0.25);
      } else if (a.kind === 'mist') {
        a.o.position.set(a.x + Math.sin(t * 0.05 + s) * 9, a.y + Math.sin(t * 0.11 + s * 2) * 1.6, a.z + Math.cos(t * 0.04 + s) * 7);
        alpha = a.alpha * (0.45 + night * 0.55);
      } else if (a.kind === 'neon') {
        // One sign in seven is faulty and buzzes; a fast car washing past lifts them all.
        const faulty = Math.abs(s) % 7 === 3;
        const buzz = faulty ? (Math.sin(t * 47 + s) > 0.55 || Math.sin(t * 3.1 + s) > 0.92 ? 0.15 : 1) : 0.92 + 0.08 * Math.sin(t * 9 + s);
        const wash = speed > 8 ? Math.max(0, 1 - Math.hypot(who.x - a.x, who.z - a.z) / 22) * 0.5 : 0;
        alpha = a.alpha * (0.16 + night * 0.84) * buzz * (1 + wash);
      } else if (a.kind === 'guide') {
        // The tunnel lights ripple as the car comes through, and the haze thickens with speed.
        const nearCar = Math.exp(-Math.hypot(who.x - a.x, who.z - a.z) * 0.06);
        alpha = a.alpha * (0.35 + night * 0.3 + nearCar * Math.min(1, speed / 14) * 1.15);
        size = a.size * (1 + nearCar * Math.min(1, speed / 20) * 1.6);
      } else if (a.kind === 'flood') {
        alpha = a.alpha * night * (0.9 + 0.1 * Math.sin(t * 2 + s));
      } else if (a.kind === 'foam') {
        const u = 0.5 + 0.5 * Math.sin(t * 0.8 + s * 1.7);
        size = a.size * (0.8 + u * 0.45); alpha = a.alpha * (0.5 + u * 0.7);
      } else if (a.kind === 'devil') {
        const cx = this.devilAt.x + Math.sin(t * 0.16) * 16, cz = this.devilAt.z + Math.cos(t * 0.13) * 13;
        const ang = t * 2.6 + s * 0.9, r = 0.5 + s * 0.34;
        a.o.position.set(cx + Math.cos(ang) * r, a.y + Math.sin(t * 0.9 + s) * 0.3, cz + Math.sin(ang) * r);
        alpha = a.alpha * (1 - night * 0.75);
      }
      a.o.scale.set(size, size * (a.kind === 'mist' ? 0.34 : a.kind === 'foam' ? 0.22 : 1), 1);
      a.o.material.opacity = Math.min(0.85, alpha * this.k);
    }
    // Gulls circle the cranes, banking into the turn.
    const portNear = this.near?.id === 'port';
    this.flock.visible = !!portNear;
    if (portNear) {
      this.gulls.forEach((g, i) => {
        const t = this.t * (0.14 + (i % 3) * 0.03) + g.seed * 1.7, r = 22 + (i % 4) * 9;
        const x = 3700 + Math.cos(t) * r, z = -640 + Math.sin(t) * r, y = g.y + Math.sin(this.t * 0.7 + i * 2.1) * 2.4;
        E.set(0, -t, 0.5 + Math.sin(this.t * 6 + i * 1.3) * 0.35); Q.setFromEuler(E);
        M.compose(V.set(x, y, z), Q, S.set(1, 1 + Math.sin(this.t * 7 + i * 2.4) * 0.55, 1));
        this.flock.setMatrixAt(i, M);
      });
      this.flock.instanceMatrix.needsUpdate = true;
    }
    // What the car stirs up: spray off wet ground, dust off dry, haze in the tunnel.
    if (ctx.ride && speed > 6 && this.near && (this.sprayAt -= dt) <= 0) {
      this.sprayAt = 0.13 / this.k;
      const back = { x: who.x - Math.sin(ctx.ride.yaw) * 2.2, z: who.z - Math.cos(ctx.ride.yaw) * 2.2 };
      if (wet > 0.22 && ['neon', 'port', 'circuit'].includes(this.near.id)) {
        this.puffs?.burst(back.x, who.y + 0.35, back.z, 3, { color: 0xaecfe4, size: 0.65, speed: 1.6, up: 1.5, life: 0.55, alpha: 0.4 });
      } else if (wet <= 0.22 && ['desert', 'pass'].includes(this.near.id)) {
        this.puffs?.burst(back.x, who.y + 0.3, back.z, 3, { color: 0xd8b98a, size: 0.9, speed: 1.3, up: 0.8, life: 0.9, alpha: 0.42 });
      } else if (this.near.id === 'tunnel' && speed > 10) {
        this.puffs?.burst(back.x, who.y + 0.8, back.z, 2, { color: 0x9a968e, size: 1.1, speed: 0.9, up: 0.5, life: 1.1, alpha: 0.3 });
      }
    }
  }
}
