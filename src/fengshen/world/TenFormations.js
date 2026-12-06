// 第二部地圖（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2World, ARENA_P2, colored } from './Part2Base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
void mergeGeometries;
// ===== 第七關 十絕陣 =====
export class TenFormations extends Part2World {
  constructor(scene) { super(scene, 's7', { sky: 0x1e1428, fog: 0x2a1e38, fogNear: 22, fogFar: 120, ground: 0x2a2630, ground2: 0x342e3a, path: 0x4a4250, pathW: 5, arena: 0x3a3444, arenaRing: 0xb06aff, hemi: [0xa89ac8, 0x14101a, 0.95], sun: [0xc0a8ff, 0.6], seed: 71, particles: { n: 400, color: 0xc8a0ff, size: 0.12, vy: 0.6, drift: 0.4, opacity: 0.6 } }); this.nextBolt = 2; }
  altar(x, z, c) { // 陣台：八角平台、黑旗、符燈
    this.add(new THREE.CylinderGeometry(3, 3.4, 0.6, 8), 0x3a3444, x, 0.3, z); this.add(new THREE.RingGeometry(2.2, 2.5, 8).rotateX(-Math.PI / 2), c, x, 0.62, z);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, px = x + Math.cos(a) * 2.6, pz = z + Math.sin(a) * 2.6; this.add(new THREE.CylinderGeometry(0.06, 0.06, 4, 5), 0x1a1a1a, px, 2, pz); this.add(new THREE.PlaneGeometry(0.8, 1.4).translate(0.4, 0, 0), 0x0a0a0a, px, 3.2, pz, a); }
    this.collide(x, z, 5.6, 5.6, 0);
  }
  build() {
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = 115 + (i % 3) * 12; this.add(new THREE.ConeGeometry(24 + (i % 4) * 6, 34 + (i % 5) * 10, 5), 0x1a1420, Math.cos(a) * rr, 14, -62 + Math.sin(a) * rr * 1.2); }
    const C = [0xff3a5a, 0xffd34a, 0x3aff9a, 0x3aa0ff, 0xb06aff];
    // 十座陣台分布兩側
    [[-18, 40], [18, 32], [-20, 14], [20, 6], [-24, -20], [24, -30], [-24, -48], [24, -56], [-30, 24], [30, -8]].forEach(([x, z], i) => this.altar(x, z, C[i % 5]));
    // 天絕陣：雷擊焦痕
    for (let i = 0; i < 14; i++) this.add(new THREE.CircleGeometry(0.8 + this.r(), 8).rotateX(-Math.PI / 2), 0x14101a, (this.r() - 0.5) * 30, 0.03, 50 - this.r() * 56);
    // 紅水陣：紅色水池（裝飾）
    for (const [x, z, r] of [[-10, -80, 3], [10, -96, 3.5], [-8, -110, 2.4]]) { this.add(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), 0x8a1a2a, x, 0.04, z); }
    // 第三區兩側：符文黑碑牆
    for (const s of [-1, 1]) for (let z = -64; z > -120; z -= 4) { const h = 6 + ((z * 7) % 3 + 3) % 3; this.box(2.2, h, 2.4, 0x1a1620, s * 17.2, 0, z - 2); this.add(new THREE.PlaneGeometry(0.4, 2.4), C[((z / 4) % 5 + 5) % 5], s * 16.05, h * 0.6, z - 2, s * -Math.PI / 2); }
    this.gate(0x2a2230, 0x1a1420, 0x6a1a2a);
    // 陣心：八卦
    const A = ARENA_P2;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; for (let b = 0; b < 3; b++) { const w = (k + b) % 2 ? 1.2 : 2.8; this.add(new THREE.PlaneGeometry(w, 0.35).rotateX(-Math.PI / 2), 0xd8c8ff, A.x + Math.cos(a) * (13 + b * 0.7), 0.53, A.z + Math.sin(a) * (13 + b * 0.7), -a + Math.PI / 2); } }
    this.add(new THREE.CircleGeometry(4, 32, 0, Math.PI).rotateX(-Math.PI / 2), 0xe8e0f0, A.x, 0.54, A.z); this.add(new THREE.CircleGeometry(4, 32, Math.PI, Math.PI).rotateX(-Math.PI / 2), 0x1a1420, A.x, 0.54, A.z);
    this.pillarsRing(8, 0x2a2230, 5);
  }
  extras() {
    // 陣旗上的鬼火燈
    const mat = new THREE.MeshBasicMaterial({ color: 0xc88aff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), mat); const x = (this.r() - 0.5) * 70, z = 50 - this.r() * 110, ph = this.r() * 6; this.root.add(m); this.anims.push((dt, t) => m.position.set(x + Math.sin(t * 0.5 + ph) * 2, 3 + Math.sin(t + ph), z)); }
    this.anims.push((dt) => { if (this.calmed) return; this.nextBolt -= dt; if (this.nextBolt <= 0) { this.nextBolt = 3 + Math.random() * 4; const c = this.scene.userData.camPos || { x: 0, z: 0 }, a = Math.random() * 6.28; this.strike(c.x + Math.cos(a) * 35, c.z + Math.sin(a) * 35); } });
  }
  calm() { super.calm(0x6a6a9a); }
}
