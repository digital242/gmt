// Phase 13 drawn: the camp, the launch, two cable towers and their cable, the
// bungee scaffold at the port, the dirt-track gantry, and the wing itself.
// One group per place, shown only when he is near it; small dressing follows the
// picture setting. No per-frame allocation: the cord and trolley reuse vectors.
import * as THREE from 'three';
import { Sculpt } from '../vehicles/models.js';
import { BUNGEE, CAMP, LAUNCH, TRACK_START, ZIP_A, ZIP_B, ZIP_SAG } from './adventure-plan.js';
import { onDirt } from '../story/adventure.js';

const MAT = {
  wood: new THREE.MeshStandardMaterial({ color: 0x7a5a38, roughness: 0.9 }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x4e3a24, roughness: 0.95 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x8a929c, roughness: 0.45, metalness: 0.6 }),
  rust: new THREE.MeshStandardMaterial({ color: 0x9a4a26, roughness: 0.8, metalness: 0.2 }),
  stone: new THREE.MeshStandardMaterial({ color: 0x8d867c, roughness: 1 }),
  canvasA: new THREE.MeshStandardMaterial({ color: 0xc8541e, roughness: 0.9, side: THREE.DoubleSide }),
  canvasB: new THREE.MeshStandardMaterial({ color: 0x1e6a8a, roughness: 0.9, side: THREE.DoubleSide }),
  canvasC: new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.9, side: THREE.DoubleSide }),
  tyre: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 1 }),
  flame: new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 }),
  cable: new THREE.MeshStandardMaterial({ color: 0x3a3f46, roughness: 0.4, metalness: 0.7 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.85 }),
};
const V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion();

function box(parent, mat, x, y, z, w, h, d, yaw = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function rod(parent, mat, ax, ay, az, bx, by, bz, r = 0.05) {
  V.set(bx - ax, by - ay, bz - az); const len = V.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
  m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  Q.setFromUnitVectors(UP, V.normalize()); m.quaternion.copy(Q);
  m.castShadow = true; parent.add(m); return m;
}
function sign(parent, text, x, y, z, yaw, w = 3.2, bg = '#20303c', fg = '#ffd98a') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = fg; g.font = '700 52px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = yaw; parent.add(m); return m;
}
function tent(parent, mat, x, y, z, yaw) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1.9, 2.1, 4, 1), mat);
  m.position.set(x, y + 1.05, z); m.rotation.y = yaw + Math.PI / 4; m.scale.set(1, 1, 1.5);
  m.castShadow = true; m.receiveShadow = true; parent.add(m);
  box(parent, MAT.darkWood, x + Math.sin(yaw) * 1.7, y + 0.55, z + Math.cos(yaw) * 1.7, 0.9, 1.1, 0.08, yaw);
}
function tower(parent, base, top, half = 1.5) {
  const h = top - base.ground;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    rod(parent, MAT.rust, base.x + sx * half * 1.5, base.ground - 0.5, base.z + sz * half * 1.5, base.x + sx * half, top, base.z + sz * half, 0.09);
  for (let i = 1; i <= 4; i++) {
    const y = base.ground + (h * i) / 4, k = half * (1.5 - 0.5 * (i / 4));
    for (const [ax, az, bx, bz] of [[-k, -k, k, -k], [k, -k, k, k], [k, k, -k, k], [-k, k, -k, -k]])
      rod(parent, MAT.steel, base.x + ax, y, base.z + az, base.x + bx, y, base.z + bz, 0.04);
    rod(parent, MAT.steel, base.x - k, y - h / 4, base.z - k, base.x + k, y, base.z - k, 0.03);
    rod(parent, MAT.steel, base.x + k, y - h / 4, base.z + k, base.x - k, y, base.z + k, 0.03);
  }
  box(parent, MAT.wood, base.x, top + 0.08, base.z, half * 2 + 0.9, 0.16, half * 2 + 0.9);
  for (let i = 0; i < 7; i++) box(parent, MAT.darkWood, base.x + half + 0.8 + i * 0.34, base.ground + (h * (6 - i)) / 7, base.z, 0.36, 0.09, 1.1);
}

export class AdventureView {
  constructor(scene, col) {
    this.detail = 1; this.groups = []; this.small = [];
    const group = (x, z, reach) => { const g = new THREE.Group(); scene.add(g); this.groups.push({ g, x, z, reach }); return g; };
    const small = (parent) => { const g = new THREE.Group(); parent.add(g); this.small.push(g); return g; };

    // ---- the camp
    const camp = group(CAMP.x, CAMP.z, 300), cs = small(camp);
    tent(camp, MAT.canvasA, CAMP.x - 8, CAMP.y, CAMP.z - 7, 0.7);
    tent(camp, MAT.canvasB, CAMP.x + 9, CAMP.y, CAMP.z - 6, -0.5);
    tent(camp, MAT.canvasC, CAMP.x + 7, CAMP.y, CAMP.z + 8, 2.6);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32), MAT.stone); m.position.set(CAMP.x + Math.sin(a) * 1.1, CAMP.y + 0.2, CAMP.z + Math.cos(a) * 1.1); m.castShadow = true; camp.add(m); }
    for (let i = 0; i < 4; i++) rod(camp, MAT.darkWood, CAMP.x - 0.7, CAMP.y + 0.16, CAMP.z - 0.7 + i * 0.45, CAMP.x + 0.7, CAMP.y + 0.22, CAMP.z - 0.55 + i * 0.45, 0.09);
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 8), MAT.flame);
    this.flame.position.set(CAMP.x, CAMP.y + 0.9, CAMP.z); camp.add(this.flame);
    for (const [dx, dz, yaw] of [[-2.6, 0, 1.57], [2.6, 0, 1.57], [0, -2.6, 0], [0, 2.6, 0]]) rod(cs, MAT.wood, CAMP.x + dx - Math.cos(yaw) * 1, CAMP.y + 0.42, CAMP.z + dz + Math.sin(yaw) * 1, CAMP.x + dx + Math.cos(yaw) * 1, CAMP.y + 0.42, CAMP.z + dz - Math.sin(yaw) * 1, 0.14);
    box(cs, MAT.wood, CAMP.x - 5, CAMP.y + 0.4, CAMP.z + 5, 0.8, 0.8, 0.8, 0.4);
    box(cs, MAT.darkWood, CAMP.x - 4.2, CAMP.y + 0.35, CAMP.z + 5.6, 0.7, 0.7, 0.7, -0.2);
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 8, 18), MAT.tyre); t.position.set(CAMP.x + 5.5, CAMP.y + 0.16 + i * 0.27, CAMP.z + 6.5); t.rotation.x = Math.PI / 2; t.castShadow = true; cs.add(t); }
    rod(camp, MAT.wood, CAMP.x - 6, CAMP.y, CAMP.z + 9, CAMP.x - 6, CAMP.y + 3.4, CAMP.z + 9, 0.07);
    rod(camp, MAT.wood, CAMP.x + 6, CAMP.y, CAMP.z + 9, CAMP.x + 6, CAMP.y + 3.4, CAMP.z + 9, 0.07);
    sign(camp, 'BAAGH RIDERS', CAMP.x, CAMP.y + 3, CAMP.z + 9, 0, 5.4);
    for (let i = 0; i < 9; i++) {
      const x = CAMP.x - 5.4 + i * 1.35, flag = box(cs, [MAT.canvasA, MAT.canvasB, MAT.white][i % 3], x, CAMP.y + 2.45 - Math.sin((i / 8) * Math.PI) * 0.3, CAMP.z + 9, 0.55, 0.7, 0.03);
      flag.rotation.z = 0.08 * Math.sin(i * 2.3);
    }

    // ---- the launch
    const launch = group(LAUNCH.x, LAUNCH.z, 320);
    box(launch, MAT.canvasB, LAUNCH.x, LAUNCH.y + 0.06, LAUNCH.z + 4, 5, 0.1, 11);
    rod(launch, MAT.steel, LAUNCH.x + 4, LAUNCH.y, LAUNCH.z - 2, LAUNCH.x + 4, LAUNCH.y + 4.6, LAUNCH.z - 2, 0.05);
    this.sock = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 10, 1, true), MAT.canvasA);
    this.sock.position.set(LAUNCH.x + 4, LAUNCH.y + 4.4, LAUNCH.z - 0.8); this.sock.rotation.x = -Math.PI / 2.25; launch.add(this.sock);
    sign(launch, 'PARAGLIDING', LAUNCH.x - 4.5, LAUNCH.y + 1.8, LAUNCH.z - 3, 0, 4);

    // ---- the cable
    const zip = group((ZIP_A.x + ZIP_B.x) / 2, (ZIP_A.z + ZIP_B.z) / 2, 520);
    tower(zip, ZIP_A, ZIP_A.top); tower(zip, ZIP_B, ZIP_B.top, 1.2);
    const pts = [];
    for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector3(ZIP_A.x + (ZIP_B.x - ZIP_A.x) * t, ZIP_A.top + (ZIP_B.top - ZIP_A.top) * t - ZIP_SAG * Math.sin(Math.PI * t), ZIP_A.z + (ZIP_B.z - ZIP_A.z) * t)); }
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.035, 5), MAT.cable);
    zip.add(cable);
    sign(zip, 'ZIPLINE', ZIP_A.x, ZIP_A.ground + 3.2, ZIP_A.z + 3.4, 0.2, 3.6);
    sign(zip, 'ZIPLINE', ZIP_B.x, ZIP_B.ground + 2.6, ZIP_B.z - 3.2, Math.PI, 3.2);
    this.trolley = new THREE.Group();
    box(this.trolley, MAT.rust, 0, 0, 0, 0.34, 0.22, 0.6);
    rod(this.trolley, MAT.steel, 0, -0.1, 0, 0, -1.5, 0, 0.035);
    this.trolley.visible = false; scene.add(this.trolley);

    // ---- the bungee tower
    const bun = group(BUNGEE.x, BUNGEE.z, 420), bs = small(bun);
    tower(bun, { x: BUNGEE.x, z: BUNGEE.z, ground: BUNGEE.ground }, BUNGEE.anchor.y - 0.4, 1.7);
    rod(bun, MAT.rust, BUNGEE.x + 1.5, BUNGEE.anchor.y - 0.4, BUNGEE.z, BUNGEE.anchor.x, BUNGEE.anchor.y, BUNGEE.z, 0.11);
    rod(bun, MAT.steel, BUNGEE.x, BUNGEE.anchor.y + 3.4, BUNGEE.z, BUNGEE.anchor.x, BUNGEE.anchor.y, BUNGEE.z, 0.04);
    rod(bun, MAT.steel, BUNGEE.x, BUNGEE.anchor.y - 0.4, BUNGEE.z, BUNGEE.x, BUNGEE.anchor.y + 3.4, BUNGEE.z, 0.07);
    box(bun, MAT.wood, BUNGEE.anchor.x + 1.6, BUNGEE.anchor.y - 0.55, BUNGEE.z, 3.4, 0.16, 2.4);
    box(bs, MAT.canvasB, BUNGEE.x + 5, BUNGEE.ground + 1.3, BUNGEE.z + 4, 3.4, 2.6, 2.8, 0.3);
    sign(bun, 'BUNGEE 40 m', BUNGEE.x + 5, BUNGEE.ground + 3.4, BUNGEE.z + 4, Math.PI / 2, 4.4);
    const cordGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.cord = new THREE.Line(cordGeo, new THREE.LineBasicMaterial({ color: 0xd83a2a }));
    this.cord.visible = false; this.cord.frustumCulled = false; scene.add(this.cord);

    // ---- the dirt track start
    const start = onDirt(0, 0), left = onDirt(0, -6.4), right = onDirt(0, 6.4);
    const track = group(TRACK_START.x, TRACK_START.z, 340), ts = small(track);
    for (const q of [left, right]) rod(track, MAT.rust, q.x, TRACK_START.y - 0.4, q.z, q.x, TRACK_START.y + 5.6, q.z, 0.11);
    rod(track, MAT.rust, left.x, TRACK_START.y + 5.4, left.z, right.x, TRACK_START.y + 5.4, right.z, 0.09);
    sign(track, 'DIRT TOURNAMENT', start.x, TRACK_START.y + 4.5, start.z, start.yaw + Math.PI, 7, '#3a2412', '#ffcf7a');
    for (let i = 0; i < 8; i++) {
      const q = onDirt(-14 + i * 6, i % 2 ? 5.6 : -5.6);
      for (let k = 0; k < 2; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 8, 18), MAT.tyre); t.position.set(q.x, TRACK_START.y + 0.18 + k * 0.29, q.z); t.rotation.x = Math.PI / 2; t.castShadow = true; ts.add(t); }
      rod(ts, MAT.wood, q.x, TRACK_START.y, q.z, q.x, TRACK_START.y + 2.6, q.z, 0.035);
      box(ts, i % 2 ? MAT.canvasA : MAT.white, q.x + 0.3, TRACK_START.y + 2.35, q.z, 0.62, 0.42, 0.03, i);
    }
    box(track, MAT.wood, TRACK_START.x - 9, TRACK_START.y + 0.45, TRACK_START.z - 7, 2.4, 0.9, 1.2, 0.5);
    box(track, MAT.darkWood, TRACK_START.x - 9, TRACK_START.y + 0.3, TRACK_START.z - 5.4, 1.6, 0.6, 1.2, 0.5);

    // ---- the wing (the parachute's cloth, wider and flatter)
    const s = new Sculpt(), W2 = 5.6, D = 1.5, H = 3.1, N = 33;
    const at = (i, v, low) => { const u = (i / N) * 2 - 1, a = u * 0.72, cell = Math.abs(Math.sin((i / 3) * Math.PI)) * 0.1; return [Math.sin(a) * W2, H - (1 - Math.cos(a)) * 2.1 + (low ? 0 : 0.34 * Math.sin(Math.min(1, v * 1.25 + 0.12) * Math.PI) + cell), D - v * D * 2 + 0.15]; };
    for (let c = 0; c < 11; c++) {
      const hex = [0xe85a1e, 0xf2f1ec, 0x1e6a8a][c % 3], I = [0, 1, 2, 3].map((k) => c * 3 + k);
      for (const low of [false, true]) s.grid('leather', I.map((i) => [0, 0.25, 0.5, 0.75, 1].map((v) => at(i, v, low))), low ? 0x8a3a14 : hex, low);
    }
    const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    this.wing = new THREE.Group(); this.wingCloth = new THREE.Group();
    for (const [, g] of s.geometries()) { const m = new THREE.Mesh(g, M); m.castShadow = true; this.wingCloth.add(m); }
    const P = [];
    for (const x of [-1, 1]) for (let i = 0; i <= 5; i++) for (const v of [0.08, 0.5, 0.92]) { const e = at(Math.round(N / 2 + x * (i * 3 + 1.5)), v, true); P.push(x * 0.26, 0.85, 0, ...e); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.wingLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xd8d8d4, transparent: true, opacity: 0.65 }));
    this.wing.add(this.wingCloth, this.wingLines);
    this.wing.rotation.order = 'YXZ'; this.wing.visible = false; scene.add(this.wing);
    this.wingRest = 0;

    // What he can stand on and bump into. Hashed by the collision world, so the
    // far places cost nothing until he is there.
    const solid = (x, y0, z, w, h, d) => ({ x0: x - w / 2, x1: x + w / 2, y0, y1: y0 + h, z0: z - d / 2, z1: z + d / 2 });
    col.add('adventure13', [
      solid(CAMP.x - 8, CAMP.y, CAMP.z - 7, 3.4, 2.1, 4.6), solid(CAMP.x + 9, CAMP.y, CAMP.z - 6, 3.4, 2.1, 4.6),
      solid(CAMP.x + 7, CAMP.y, CAMP.z + 8, 3.4, 2.1, 4.6), solid(CAMP.x, CAMP.y, CAMP.z, 2.2, 0.8, 2.2),
      solid(ZIP_A.x, ZIP_A.ground, ZIP_A.z, 3.4, ZIP_A.top - ZIP_A.ground, 3.4),
      solid(ZIP_A.x, ZIP_A.top, ZIP_A.z, 4.4, 0.25, 4.4),
      solid(ZIP_B.x, ZIP_B.ground, ZIP_B.z, 2.8, ZIP_B.top - ZIP_B.ground, 2.8),
      solid(ZIP_B.x, ZIP_B.top, ZIP_B.z, 3.6, 0.25, 3.6),
      solid(BUNGEE.x, BUNGEE.ground, BUNGEE.z, 3.8, BUNGEE.anchor.y, 3.8),
      solid(BUNGEE.anchor.x + 1.6, BUNGEE.anchor.y - 0.65, BUNGEE.z, 3.4, 0.25, 2.4),
      solid(left.x, TRACK_START.y, left.z, 0.5, 5.6, 0.5), solid(right.x, TRACK_START.y, right.z, 0.5, 5.6, 0.5),
    ]);
    this.t = 0;
  }
  set(detail) { this.detail = detail; for (const g of this.small) g.visible = detail > 0.05; }
  /** p: him. zip/bungee/glider: the live logic, or null. */
  update(dt, p, zip, bungee, glider) {
    this.t += dt;
    for (const q of this.groups) q.g.visible = Math.hypot(p.x - q.x, p.z - q.z) < q.reach;
    if (this.flame) { const k = 1 + Math.sin(this.t * 9.3) * 0.16 + Math.sin(this.t * 23.7) * 0.08; this.flame.scale.set(k, 1 + Math.sin(this.t * 11.1) * 0.22, k); }
    if (this.sock) this.sock.rotation.z = Math.sin(this.t * 1.7) * 0.14;
    if (zip?.on) {
      const q = zip.point(); this.trolley.visible = true;
      this.trolley.position.set(q.x, q.y - 0.12, q.z);
      this.trolley.rotation.y = Math.atan2(ZIP_B.x - ZIP_A.x, ZIP_B.z - ZIP_A.z);
    } else this.trolley.visible = false;
    if (bungee?.on) {
      this.cord.visible = true;
      const pos = this.cord.geometry.getAttribute('position');
      pos.setXYZ(0, BUNGEE.anchor.x, BUNGEE.anchor.y, BUNGEE.anchor.z);
      pos.setXYZ(1, p.x, p.y + 1.1, p.z); pos.needsUpdate = true;
    } else this.cord.visible = false;
    if (glider?.on) {
      this.wingRest = 1.6; this.wing.visible = true;
      this.wing.position.set(p.x, p.y, p.z);
      this.wing.rotation.set(glider.state === 'run' ? -0.24 * (1 - glider.open) : clampPitch(glider), glider.yaw, glider.bank * 0.8);
      const o = glider.open, k = o * o * (3 - 2 * o);
      this.wingCloth.scale.set(0.15 + 0.85 * k, 0.45 + 0.55 * k, 0.35 + 0.65 * k);
      this.wingLines.visible = o > 0.45;
    } else if (this.wingRest > 0) {
      this.wingRest -= dt;
      this.wingCloth.scale.y = Math.max(0.12, this.wingRest / 1.6);
      this.wing.position.y -= dt * 2.2; this.wingLines.visible = false;
      if (this.wingRest <= 0) this.wing.visible = false;
    }
  }
}
const clampPitch = (g) => Math.max(-0.3, Math.min(0.34, (g.speed - 10) * 0.028 + (g.stall ? 0.24 : 0)));
void W;
