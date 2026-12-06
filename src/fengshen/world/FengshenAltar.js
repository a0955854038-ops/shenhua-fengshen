// 第二部地圖（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2World, ARENA_P2, colored } from './Part2Base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
void mergeGeometries;
// ===== 第十關 封神台 =====
export class FengshenAltar extends Part2World {
  constructor(scene) { super(scene, 's10', { sky: 0x9ac0f0, fog: 0xd8e8ff, fogNear: 40, fogFar: 170, ground: 0xe8eef8, ground2: 0xf4f8ff, path: 0xf0ece0, pathW: 7, arena: 0xf0ece0, arenaRing: 0xe0c060, hemi: [0xffffff, 0x8aa0c8, 1.15], sun: [0xfff0d0, 1.1], seed: 101, particles: { n: 500, color: 0xffe8a0, size: 0.14, vy: 0.8, drift: 0.4, opacity: 0.8 } }); }
  build() {
    const JADE = 0xf0ece0, GOLD = 0xd8b048, RED = 0xb03a2a;
    // 雲海（地面上的雲團）
    for (let i = 0; i < 90; i++) { const x = (this.r() < 0.5 ? -1 : 1) * (6 + this.r() * 50), z = 58 - this.r() * 240, r = 1.5 + this.r() * 3.5; if (z < -62 && Math.abs(x) < 18) continue; this.add(new THREE.SphereGeometry(r, 10, 6), this.r() < 0.5 ? 0xffffff : 0xe8f0ff, x, r * 0.3, z); if (Math.abs(x) < 26 && r > 3) this.collide(x, z, r * 1.2, r * 1.2, 0); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, rr = 120; this.add(new THREE.SphereGeometry(18 + (i % 4) * 5, 10, 6), 0xf0f4ff, Math.cos(a) * rr, 2, -62 + Math.sin(a) * rr * 1.2); }
    // 南天門
    const gz = 46; for (const s of [-1, 1]) { this.box(2.2, 12, 2.2, RED, s * 6, 0, gz); this.collide(s * 6, gz, 2.2, 2.2); this.box(8, 9, 3, JADE, s * 11, 0, gz); this.collide(s * 11, gz, 8, 3); this.add(new THREE.CylinderGeometry(0.6, 0.6, 9, 12), GOLD, s * 6, 4.5, gz + 1.6); }
    this.box(18, 1.4, 3, RED, 0, 12, gz); this.eaves(16, 3, 0x2a3a6a, 0, 13.4, gz, GOLD); this.eaves(10, 2, 0x2a3a6a, 0, 15.6, gz, GOLD); this.box(4.6, 1.3, 0.2, 0x1a2a5a, 0, 10.3, gz + 1.6); this.box(4.2, 0.9, 0.25, GOLD, 0, 10.5, gz + 1.65);
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 15 : -200, maxX: s > 0 ? 200 : -15, minZ: gz - 1.5, maxZ: gz + 1.5 });
    // 雲海天橋：白玉欄杆
    for (const s of [-1, 1]) for (let z = -10; z > -62; z -= 2.5) { this.box(0.4, 1.2, 0.4, JADE, s * 24, 0, z); this.box(0.2, 0.2, 2.5, JADE, s * 24, 1.0, z - 1.25); }
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 24 : -200, maxX: s > 0 ? 200 : -24, minZ: -62, maxZ: -8 });
    this.add(new THREE.PlaneGeometry(48, 54).rotateX(-Math.PI / 2), JADE, 0, 0.03, -35);
    // 封神台前：金色香爐、仙鶴石雕
    for (const s of [-1, 1]) for (const z of [-78, -100]) { this.add(new THREE.CylinderGeometry(1, 1.3, 1.6, 8), GOLD, s * 9, 0.8, z); this.add(new THREE.ConeGeometry(0.9, 1, 8), GOLD, s * 9, 2.1, z); this.collide(s * 9, z, 2.4, 2.4); }
    for (const s of [-1, 1]) for (let z = -64; z > -120; z -= 4) { this.box(1.2, 3.2, 1.2, JADE, s * 16.6, 0, z - 2); this.add(new THREE.SphereGeometry(0.5, 8, 6), GOLD, s * 16.6, 3.6, z - 2); }
    this.gate(RED, 0x2a3a6a, GOLD, 10);
    // 封神台：三層高台＋背後高塔
    const A = ARENA_P2; this.add(new THREE.CircleGeometry(8, 8).rotateX(-Math.PI / 2), GOLD, A.x, 0.53, A.z); this.add(new THREE.RingGeometry(14, 14.5, 64).rotateX(-Math.PI / 2), GOLD, A.x, 0.53, A.z);
    this.pillarsRing(8, RED, 6);
    const tz = A.z - 34; for (let k = 0; k < 4; k++) { const w = 26 - k * 5; this.box(w, 3, w * 0.8, JADE, 0, k * 3, tz); }
    this.box(8, 10, 6, RED, 0, 12, tz); this.eaves(8, 6, 0x2a3a6a, 0, 22, tz, GOLD); this.box(4, 2.2, 0.3, 0x1a2a5a, 0, 17, tz + 3.1); this.box(3.6, 1.6, 0.35, GOLD, 0, 17.3, tz + 3.15); // 「封神台」匾
  }
  extras() {
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 120, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.set(0, 60, ARENA_P2.z - 34); this.root.add(this.beam); this.anims.push((dt, t) => { this.beam.material.opacity = 0.14 + Math.sin(t * 1.5) * 0.05; });
    // 飄動的雲帶
    const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(4 + this.r() * 4, 10, 6), cm); m.scale.y = 0.3; const x0 = -80 + this.r() * 160, z = 40 - this.r() * 220, y = 14 + this.r() * 14, sp = 1 + this.r() * 2; this.root.add(m); this.anims.push((dt, t) => { m.position.set(((x0 + t * sp + 80) % 160) - 80, y, z); }); }
  }
  calm() { super.calm(0xc8e0ff, 0xf0f4ff); this.beam.material.color.set(0xffffff); }
}
