// 第二部地圖（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2World, ARENA_P2, colored } from './Part2Base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
void mergeGeometries;
// ===== 第八關 九曲黃河陣 =====
export class YellowRiver extends Part2World {
  constructor(scene) { super(scene, 's8', { sky: 0xc8a870, fog: 0xc8a870, fogNear: 18, fogFar: 110, ground: 0xc8a868, ground2: 0xb8985a, path: 0x9a8058, pathW: 5, arena: 0xa88a5a, arenaRing: 0x6aff9a, hemi: [0xffe8c0, 0x5a4a2a, 1.1], sun: [0xffd8a0, 0.9], seed: 81, calmHide: true, particles: { n: 900, color: 0xd8b878, size: 0.18, vy: 0.2, drift: 0.5, wind: 9, h: 10, add: false, opacity: 0.55 } }); }
  build() {
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, rr = 115 + (i % 3) * 12; this.add(new THREE.SphereGeometry(30 + (i % 4) * 8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xb89a62, Math.cos(a) * rr, 0, -62 + Math.sin(a) * rr * 1.2); }
    // 黃河：渡口兩側的河道（不可走）＋渡船、碼頭
    for (const s of [-1, 1]) { this.add(new THREE.PlaneGeometry(40, 70).rotateX(-Math.PI / 2), 0x9a7a3a, s * 40, 0.05, 20); this.boxes.push({ minX: s > 0 ? 20 : -200, maxX: s > 0 ? 200 : -20, minZ: -10, maxZ: 60 }); }
    for (const s of [-1, 1]) { this.box(6, 0.4, 3, 0x6a4a2a, s * 17, 0, 34); this.box(4, 0.8, 1.6, 0x5a3a1a, s * 24, 0.1, 26); this.add(new THREE.CylinderGeometry(0.06, 0.06, 4, 5), 0x3a2a1a, s * 24, 2.4, 26); }
    for (const [x, z] of [[-14, 46], [13, 18], [-13, 8], [12, 0]]) { this.add(new THREE.DodecahedronGeometry(1.4, 0), 0x8a7a5a, x, 0.7, z); this.collide(x, z, 2, 2, 0); }
    // 黃沙古道：沙丘、枯骨
    for (const [x, z, r] of [[-26, -20, 6], [26, -26, 7], [-28, -48, 6], [28, -52, 6], [-12, -30, 2.5], [12, -44, 2.5]]) { this.add(new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8b878, x, -r * 0.4, z); this.collide(x, z, r * 1.2, r * 1.2, 0); }
    for (let i = 0; i < 6; i++) { const x = (this.r() - 0.5) * 30, z = -14 - this.r() * 44; this.add(new THREE.TorusGeometry(0.4, 0.07, 4, 10, Math.PI), 0xe8e0c8, x, 0.1, z, this.r() * 3, Math.PI / 2); }
    // 九曲燈陣：左右交錯的矮牆（九曲）
    for (let i = 0; i < 9; i++) { const z = -66 - i * 6, s = i % 2 ? 1 : -1; this.box(9, 1.6, 0.8, 0x8a6a3a, s * 10, 0, z); this.box(9.4, 0.3, 1.0, 0x6a4a2a, s * 10, 1.6, z); this.collide(s * 10, z, 9, 0.8); }
    for (const s of [-1, 1]) for (let z = -62; z > -120; z -= 5) this.box(3, 4 + (z % 3 ? 1 : 0), 5, 0x9a7a4a, s * 17.5, 0, z - 2.5);
    this.gate(0x8a6a3a, 0x5a3a24, 0x2a6a4a);
    // 陣中：九道曲線水紋
    const A = ARENA_P2;
    for (let k = 0; k < 9; k++) this.add(new THREE.TorusGeometry(4 + k * 1.8, 0.12, 4, 48, Math.PI * (0.6 + (k % 3) * 0.3)).rotateX(-Math.PI / 2), k % 2 ? 0xe8c84a : 0x6ac89a, A.x, 0.54, A.z, k * 0.8);
    this.pillarsRing(9, 0x8a6a3a, 4.5);
  }
  extras() {
    // 河面波光
    const wmat = new THREE.MeshBasicMaterial({ color: 0xe8c878, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, m = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.3).rotateX(-Math.PI / 2), wmat); const x = s * (24 + this.r() * 30), z = 52 - this.r() * 60, ph = this.r() * 6; m.position.set(x, 0.08, z); this.root.add(m); this.anims.push((dt, t) => { m.position.z = z + ((t * 2 + ph) % 6); m.scale.x = 0.6 + Math.sin(t * 2 + ph) * 0.4; }); }
  }
  calm() { super.calm(0xe8d0a0); this.scene.fog.near = 60; }
}
