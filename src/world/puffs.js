// Dust off the ground and paper in the air. A fixed handful of each, reused for ever.
import * as THREE from 'three';
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
export class Puffs {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(0.5, 'rgba(255,255,255,.3)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
    this.dust = Array.from({ length: 36 }, () => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); o.visible = false; scene.add(o); return { o, t: 9, life: 1, v: { x: 0, y: 0, z: 0 } }; }); this.next = 0;
    this.sheet = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshStandardMaterial({ color: 0xf3e4c0, side: THREE.DoubleSide, roughness: 0.9 }), 40); this.sheet.frustumCulled = false; this.sheet.visible = false; scene.add(this.sheet); this.leaf = Array.from({ length: 40 }, () => ({ t: 99 }));
  }
  burst(x, y, z, n = 4, { color = 0xd8b27c, size = 0.5, speed = 1, up = 0.6, life = 0.7, alpha = 0.55 } = {}) { for (let i = 0; i < n; i++) { const p = this.dust[this.next++ % 36], a = Math.random() * 6.28, k = speed * (0.4 + Math.random() * 0.8); p.t = 0; p.life = life * (0.7 + Math.random() * 0.6); p.size = size * (0.7 + Math.random() * 0.6); p.alpha = alpha; p.v = { x: Math.sin(a) * k, y: up * (0.5 + Math.random()), z: Math.cos(a) * k }; p.o.material.color.setHex(color); p.o.position.set(x, y, z); p.o.visible = true; } }
  paper(x, y, z) { for (const p of this.leaf) Object.assign(p, { t: 0, x, y, z, vx: (Math.random() - 0.5) * 3.4, vy: 2.2 + Math.random() * 2.6, vz: (Math.random() - 0.5) * 3.4, a: Math.random() * 6, b: Math.random() * 6, w: 3 + Math.random() * 6 }); this.ground = y - 0.62; this.sheet.visible = true; }
  update(dt) {
    for (const p of this.dust) { if (!p.o.visible) continue; p.t += dt; const u = p.t / p.life; if (u >= 1) { p.o.visible = false; continue; } const k = Math.exp(-2.4 * dt); p.v.x *= k; p.v.y *= k; p.v.z *= k; p.o.position.x += p.v.x * dt; p.o.position.y += p.v.y * dt; p.o.position.z += p.v.z * dt; p.o.scale.setScalar(p.size * (0.5 + u * 1.3)); p.o.material.opacity = p.alpha * (1 - u) * Math.min(1, u * 8); }
    if (this.sheet.visible) { let on = false; this.leaf.forEach((p, i) => { p.t += dt; if (p.t < 7) { on = true; const k = Math.exp(-1.8 * dt); p.vx *= k; p.vz *= k; p.vy = Math.max(-0.9, p.vy - 5 * dt); if (p.y > this.ground + 0.02) { p.x += (p.vx + Math.sin(p.t * p.w) * 0.4) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; p.b += dt * 2; } else p.a = Math.PI / 2; } m.compose(v.set(p.x ?? 0, Math.max(this.ground + 0.02, p.y ?? 0), p.z ?? 0), q.setFromEuler(e.set(p.a ?? 0, p.b ?? 0, 0)), s.setScalar(p.t < 6 ? 1 : Math.max(0.001, 7 - p.t))); this.sheet.setMatrixAt(i, m); }); this.sheet.instanceMatrix.needsUpdate = true; this.sheet.visible = on; }
  }
}
