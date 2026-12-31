// Phase 15 drawn: thana interiors and yards, hospital/fire/depot forecourts,
// and Lal Basti with its beat-by-beat upgrades. One group per site, shown only
// when he is near it; small dressing follows the picture setting, exactly as
// adventure-view.js does it. Geometries and materials are shared and pooled;
// nothing is allocated per frame (the hose spray reuses its sprites).
//
// INTEGRATION CONTRACT (main.js, coordinator-owned):
//   import { ServicesView } from './world/services-view.js';
//   const services = new ServicesView(scene, col, puffs); // col/puffs optional
//   services.set(QUALITY[options.quality].detail ?? 1);   // beside adventureView.set
//   services.update(dt, hero.pos, { slumStage, night: sky.night,
//                                   alarm: <bool|siteId>, fire: <{x,y,z,intensity}|null> });
//   - slumStage: -1..5, upgrades with stage <= slumStage are shown (default -1,
//     i.e. none until the arc says so). setSlumStage(n) does the same directly.
//   - alarm: true flashes every fire brigade's alarm lamp; a site id
//     ('fire-kharghar-fire-brigade') flashes only that one. ringBell(siteId)
//     flashes one brigade for ~6 s without holding state.
//   - fire: a live incident; hose spray arcs in from the nearest brigade side
//     and steam rises off the spot, scaled by intensity 0..1. Or call
//     setFireIncident(pos, intensity) / setFireIncident(null) directly.
//   - Interaction prompts and NPC posts come from services-plan.js
//     (SERVICE_POINTS / SERVICE_POSTS); this view only draws.
//   - dispose() removes everything and drops its collision boxes.
import * as THREE from 'three';
import { SERVICE_PROPS, SERVICE_SITES } from './services-plan.js';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  flat: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  sphere: new THREE.SphereGeometry(0.5, 12, 9),
  cone: new THREE.ConeGeometry(0.5, 1, 12),
  torus: new THREE.TorusGeometry(0.38, 0.13, 8, 20),
  plane: new THREE.PlaneGeometry(1, 1),
};
const mats = new Map(), signMats = new Map();
function mat(hue, basic = false) {
  const k = basic ? `b${hue}` : `s${hue}`;
  let m = mats.get(k);
  if (!m) {
    m = basic
      ? new THREE.MeshBasicMaterial({ color: hue })
      : new THREE.MeshStandardMaterial({ color: hue, roughness: 0.85, metalness: 0.05 });
    mats.set(k, m);
  }
  return m;
}
/** Canvas sign, cached by text and colours (the adventure-view pattern). */
function signMat(text, bg, fg) {
  const k = `${text}|${bg}|${fg}`;
  let m = signMats.get(k);
  if (m) return m;
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = fg; g.font = '700 54px Inter';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  signMats.set(k, m);
  return m;
}
function softTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.5, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();

export class ServicesView {
  /** scene: THREE.Scene. col: CollisionWorld (optional). puffs: Puffs (optional, for spray). */
  constructor(scene, col = null, puffs = null) {
    this.scene = scene; this.col = col; this.puffs = puffs;
    this.detail = 1; this.t = 0;
    this.slumStage = -1; this.alarm = false; this.bellT = 0; this.bellSite = null;
    this.fire = null; this.sprayAt = 0;
    this.groups = []; this.small = []; this.upgrades = [[], [], [], [], [], []];
    this.alarms = []; this.bulbMat = mat(0xffd98a, true);

    const bySite = new Map();
    for (const s of SERVICE_SITES) {
      const g = new THREE.Group(); g.name = `services ${s.id}`; g.visible = false;
      const small = new THREE.Group(); g.add(small);
      scene.add(g);
      const rec = { s, g, small };
      this.groups.push(rec); this.small.push(small); bySite.set(s.id, rec);
    }
    const solids = [];
    for (const p of SERVICE_PROPS) {
      const rec = bySite.get(p.site);
      const parent = p.detail ? rec.small : rec.g;
      let mesh;
      if (p.shape === 'sign') {
        mesh = new THREE.Mesh(GEO.plane, signMat(p.text, p.bg, p.fg));
        mesh.scale.set(p.w, p.h, 1);
        // A backing board so the sign reads from behind as a board, not a ghost.
        const back = new THREE.Mesh(GEO.box, mat(0x4a4038));
        back.scale.set(p.w, p.h, 0.05); back.position.set(p.x, p.y, p.z); back.rotation.y = p.yaw;
        back.castShadow = true; parent.add(back);
        if (p.stage !== undefined) this.upgrades[p.stage].push(back);
      } else if (p.shape === 'rod') {
        // Festival string: a sagging wire as three straight runs.
        mesh = new THREE.Group();
        let px = p.x, py = p.y, pz = p.z;
        for (let i = 1; i <= 3; i++) {
          const t = i / 3;
          const qx = p.x + (p.x2 - p.x) * t, qz = p.z + (p.z2 - p.z) * t;
          const qy = p.y + (p.y2 - p.y) * t - Math.sin(t * Math.PI) * (p.sag ?? 0);
          const run = new THREE.Mesh(GEO.cyl, mat(p.hue));
          V.set(qx - px, qy - py, qz - pz);
          const len = V.length();
          run.scale.set(0.05, len, 0.05);
          run.position.set((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2);
          Q.setFromUnitVectors(UP, V.normalize()); run.quaternion.copy(Q);
          mesh.add(run);
          px = qx; py = qy; pz = qz;
        }
      } else {
        const glow = p.kind === 'bulb' || p.kind === 'lamp-head' || p.kind === 'alarm';
        mesh = new THREE.Mesh(GEO[p.shape] ?? GEO.box, p.kind === 'bulb' ? this.bulbMat : mat(p.hue, glow));
        mesh.scale.set(p.w, p.h, p.d);
        mesh.castShadow = p.shape !== 'flat';
        mesh.receiveShadow = true;
        if (p.kind === 'alarm') {
          mesh.material = new THREE.MeshBasicMaterial({ color: 0x7a1c14 });
          this.alarms.push({ site: p.site, mesh });
        }
        if (p.kind === 'lamp-head') mesh.material = this.bulbMat;
      }
      mesh.position.set(p.x, p.y, p.z);
      if (p.shape !== 'rod') mesh.rotation.y = p.yaw;
      parent.add(mesh);
      if (p.stage !== undefined) this.upgrades[p.stage].push(mesh);
      if (p.solid && col) {
        const c = Math.abs(Math.cos(p.yaw)), s = Math.abs(Math.sin(p.yaw));
        const ex = (p.w * c + p.d * s) / 2, ez = (p.w * s + p.d * c) / 2;
        solids.push({ x0: p.x - ex, x1: p.x + ex, y0: p.y - p.h / 2, y1: p.y + p.h / 2, z0: p.z - ez, z1: p.z + ez });
      }
    }
    if (col && solids.length) col.add('services15', solids);
    this.setSlumStage(this.slumStage);

    // Hose spray: a fixed pool of sprites, reused for ever.
    const map = softTexture();
    this.spray = Array.from({ length: 42 }, () => {
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0, color: 0xcfe4f2 }));
      o.visible = false; o.renderOrder = 4; scene.add(o);
      return { o, t: 9, life: 1, vx: 0, vy: 0, vz: 0, size: 1, alpha: 0.5 };
    });
    this.sprayNext = 0;
    this.fireSites = SERVICE_SITES.filter((s) => s.kind === 'fire');
  }

  /** Picture setting, as adventure-view: 0 hides the small dressing. */
  set(detail) {
    this.detail = detail;
    for (const g of this.small) g.visible = detail > 0.05;
  }
  /** Reveal Lal Basti upgrades up to beat n (0..5; -1 for none). */
  setSlumStage(n) {
    this.slumStage = Math.max(-1, Math.min(5, Math.round(n ?? -1)));
    for (let i = 0; i < 6; i++) for (const m of this.upgrades[i]) m.visible = i <= this.slumStage;
  }
  /** Flash one brigade's alarm lamp for a few seconds. */
  ringBell(siteId) { this.bellSite = siteId ?? null; this.bellT = 6; }
  /** A live fire: pos {x,y,z} (or null to clear), intensity 0..1. */
  setFireIncident(pos, intensity = 0.7) {
    this.fire = pos ? { x: pos.x, y: pos.y ?? 0, z: pos.z, k: Math.max(0, Math.min(1, intensity)) } : null;
  }
  /**
   * dt seconds; p: the hero {x,y,z}; state: {slumStage?, night? 0..1,
   * alarm? bool|siteId, fire? {x,y,z,intensity}|null}. All optional; absent
   * keys leave the previous setting alone (fire: pass null to clear).
   */
  update(dt, p, state = {}) {
    this.t += dt;
    if (state.slumStage !== undefined && state.slumStage !== this.slumStage) this.setSlumStage(state.slumStage);
    if (state.alarm !== undefined) this.alarm = state.alarm;
    if ('fire' in state) {
      const f = state.fire;
      if (!f) this.fire = null;
      else if (!this.fire || this.fire.x !== f.x || this.fire.z !== f.z) this.setFireIncident(f, f.intensity ?? 0.7);
      else this.fire.k = Math.max(0, Math.min(1, f.intensity ?? this.fire.k));
    }
    for (const rec of this.groups)
      rec.g.visible = Math.hypot(p.x - rec.s.x, p.z - rec.s.z) < rec.s.reach;
    // Alarm lamps: a hard two-tone flash while the bell rings.
    if (this.bellT > 0) this.bellT -= dt;
    const flash = Math.sin(this.t * 11) > 0;
    for (const a of this.alarms) {
      const on = this.alarm === true || this.alarm === a.site || (this.bellT > 0 && (!this.bellSite || this.bellSite === a.site));
      a.mesh.material.color.setHex(on ? (flash ? 0xff4a3a : 0x8a1c14) : 0x7a1c14);
      const s = on && flash ? 0.46 : 0.34;
      a.mesh.scale.set(s, s, s);
    }
    // Festival bulbs and street lamps come up with the dark.
    const night = state.night ?? 0;
    this.bulbMat.color.setHex(0xffd98a).multiplyScalar(0.45 + night * 1.15);
    this.#spray(dt);
  }
  #spray(dt) {
    const f = this.fire;
    if (f && f.k > 0.02 && (this.sprayAt -= dt) <= 0) {
      this.sprayAt = 0.05 / Math.max(0.15, f.k);
      // Nozzle: 7 m from the fire, on the side of the nearest brigade.
      let bx = f.x + 7, bz = f.z, bd = Infinity;
      for (const s of this.fireSites) {
        const d = Math.hypot(s.x - f.x, s.z - f.z);
        if (d < bd) { bd = d; const l = d || 1; bx = f.x + ((s.x - f.x) / l) * 7; bz = f.z + ((s.z - f.z) / l) * 7; }
      }
      for (let i = 0; i < 3; i++) {
        const q = this.spray[this.sprayNext++ % this.spray.length];
        const a = (this.sprayNext * 2.399963) % (Math.PI * 2); // golden angle, no rng state
        q.t = 0; q.life = 0.85; q.size = 0.7 + f.k * 1.1; q.alpha = 0.34 + f.k * 0.3;
        q.o.material.color.setHex(i === 2 ? 0xe8ecec : 0xcfe4f2); // every third is steam
        q.o.position.set(bx, f.y + 1.25, bz);
        q.vx = (f.x - bx) * 1.15 + Math.sin(a) * 0.7;
        q.vz = (f.z - bz) * 1.15 + Math.cos(a) * 0.7;
        q.vy = 3.4 + f.k * 1.6;
        q.o.visible = true;
      }
      this.puffs?.burst(f.x, f.y + 0.7, f.z, 1, { color: 0xd8d4cc, size: 1.0, speed: 0.5, up: 1.6, life: 1.3, alpha: 0.32 });
    }
    for (const q of this.spray) {
      if (!q.o.visible) continue;
      q.t += dt;
      const u = q.t / q.life;
      if (u >= 1) { q.o.visible = false; continue; }
      q.vy -= 6.5 * dt;
      q.o.position.x += q.vx * dt; q.o.position.y += q.vy * dt; q.o.position.z += q.vz * dt;
      const s = q.size * (0.5 + u * 1.5);
      q.o.scale.set(s, s, 1);
      q.o.material.opacity = q.alpha * (1 - u) * Math.min(1, u * 7);
    }
  }
  dispose() {
    for (const rec of this.groups) this.scene.remove(rec.g);
    for (const q of this.spray) { this.scene.remove(q.o); q.o.material.dispose(); }
    for (const a of this.alarms) a.mesh.material.dispose();
    this.col?.remove('services15');
    this.groups.length = 0; this.small.length = 0; this.alarms.length = 0;
    // Shared geometries/materials/sign textures stay cached for a rebuild,
    // as in the other views; they are a handful of small buffers.
  }
}
