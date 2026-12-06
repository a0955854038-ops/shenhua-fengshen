// 第二部地圖（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2World, ARENA_P2, colored } from './Part2Base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
void mergeGeometries;
// ===== 第六關 金雞嶺 =====
export class GoldenRidge extends Part2World {
  constructor(scene) { super(scene, 's6', { sky: 0xd8905a, fog: 0xd89a6a, fogNear: 35, ground: 0x6a5a3a, ground2: 0x7a6a42, path: 0x8a7458, pathW: 6, arena: 0x8a7a5a, arenaRing: 0xc8a040, hemi: [0xffd8a8, 0x3a2a1a, 1.05], sun: [0xffb070, 1.0], seed: 61, particles: { n: 260, color: 0xe8a040, size: 0.2, vy: -1.2, drift: 1.2, wind: 0.8, add: false, opacity: 0.9 } }); }
  tent(x, z, s = 1, c = 0xc8b088) { this.add(new THREE.ConeGeometry(2.2 * s, 2.6 * s, 4), c, x, 1.3 * s, z, Math.PI / 4); this.box(0.8 * s, 1.2 * s, 0.1, 0x3a2a1a, x, 0, z + 1.5 * s); this.collide(x, z, 3 * s, 3 * s); }
  palisade(x0, x1, z) { for (let x = x0; x <= x1; x += 0.6) this.add(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 5), 0x6a4a2a, x, 1.3, z); for (let x = x0; x <= x1; x += 0.6) this.add(new THREE.ConeGeometry(0.17, 0.4, 5), 0x6a4a2a, x, 2.8, z); this.boxes.push({ minX: Math.min(x0, x1) - 0.2, maxX: Math.max(x0, x1) + 0.2, minZ: z - 0.3, maxZ: z + 0.3 }); }
  build() {
    // 遠山（金色斜陽下的山嶺）
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = 115 + (i % 3) * 12; this.add(new THREE.ConeGeometry(26 + (i % 4) * 6, 38 + (i % 5) * 12, 5), i % 2 ? 0x7a5a3a : 0x8a6a42, Math.cos(a) * rr, 16, -62 + Math.sin(a) * rr * 1.2); }
    // 嶺下營寨：帳篷、柵欄、營門、兵器架
    for (const [x, z] of [[-16, 44], [16, 40], [-20, 28], [18, 22], [-16, 12], [16, 4], [-26, 36], [26, 30]]) this.tent(x, z, 1, (x * 7 + z) % 3 ? 0xc8b088 : 0xa88a5a);
    this.palisade(-40, -4, 50); this.palisade(4, 40, 50);
    for (const s of [-1, 1]) { this.box(1, 5, 1, 0x5a3a1a, s * 4, 0, 50); } this.box(9, 0.8, 1, 0x5a3a1a, 0, 5, 50);
    for (const [x, z] of [[-6, 34], [6, 18]]) { this.box(2, 1.6, 0.3, 0x5a3a1a, x, 0, z); for (let k = 0; k < 4; k++) this.add(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4), 0x9a9a9a, x - 0.7 + k * 0.45, 1.3, z + 0.2, 0, 0.2); this.collide(x, z, 2, 0.6); }
    // 糧草營：草垛
    for (const [x, z] of [[-26, -16], [26, -22], [-28, -44], [28, -50], [-22, -58], [22, -12]]) { this.add(new THREE.CylinderGeometry(1.6, 2, 2.4, 10), 0xc8a85a, x, 1.2, z); this.add(new THREE.ConeGeometry(1.8, 1.2, 10), 0xb8984a, x, 3.0, z); this.collide(x, z, 3.6, 3.6); }
    for (const [x, z] of [[-24, -20], [24, -28], [-24, -46], [24, -50]]) this.tent(x + (x > 0 ? 6 : -6), z, 1.2, 0x8a6a4a);
    // 嶺上關隘：兩側岩壁
    for (const s of [-1, 1]) for (let z = -62; z > -120; z -= 5) { const h = 9 + ((z * 3) % 4 + 4) % 4 * 2; this.add(new THREE.BoxGeometry(7, h, 6), s > 0 ? 0x7a6448 : 0x6a563c, s * 19.5, h / 2, z - 2.5, 0.1 * s); }
    this.gate(0x7a2a1a, 0x3a2a24, 0x1a1a3a);
    // 嶺頂：五色旌旗
    const A = ARENA_P2, R5 = [0xd83a3a, 0xe8c83a, 0x3ac85a, 0x3a7ad8, 0x9a4ad8];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = A.x + Math.cos(a) * (A.r - 2), z = A.z + Math.sin(a) * (A.r - 2); this.add(new THREE.CylinderGeometry(0.1, 0.12, 7, 6), 0x3a2a1a, x, 3.5, z); this.add(new THREE.PlaneGeometry(1.4, 2.4).translate(0.7, 0, 0), R5[k % 5], x, 5.4, z, -a); this.collide(x, z, 0.6, 0.6); }
    this.add(new THREE.CircleGeometry(6, 5).rotateX(-Math.PI / 2), 0xc8a040, A.x, 0.53, A.z);
  }
  extras() {
    const trunk = colored(new THREE.CylinderGeometry(0.2, 0.32, 3, 6).translate(0, 1.5, 0), 0x4a3020), c1 = colored(new THREE.SphereGeometry(1.8, 8, 6).translate(0, 4, 0), 0xd8782a), c2 = colored(new THREE.SphereGeometry(1.3, 8, 6).translate(0.8, 5, 0.3), 0xe8a03a);
    this.trees(160, [trunk, c1, c2], 58, -60, 8);
    this.pointLight(0xff9a4a, 1.2, 30, 0, 5, 30); this.pointLight(0xff9a4a, 1.0, 30, 0, 5, -40);
  }
  calm() { super.calm(0xe8b88a); }
}
