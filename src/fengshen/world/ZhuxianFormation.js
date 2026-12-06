// 第二部地圖（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2World, ARENA_P2, colored } from './Part2Base.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
void mergeGeometries;
// ===== 第九關 誅仙陣 =====
export class ZhuxianFormation extends Part2World {
  constructor(scene) { super(scene, 's9', { sky: 0x2a0a12, fog: 0x3a1018, fogNear: 25, fogFar: 130, ground: 0x3a2a2a, ground2: 0x2a1e20, path: 0x5a4444, pathW: 5, arena: 0x4a3a3a, arenaRing: 0xff3a3a, hemi: [0xffa0a0, 0x1a0a0a, 0.95], sun: [0xff7a6a, 0.7], seed: 91, particles: { n: 500, color: 0xff5a4a, size: 0.13, vy: 1.2, drift: 0.6, opacity: 0.75 } }); }
  sword(x, z, s = 1, ry = 0, tilt = 0) { this.add(new THREE.BoxGeometry(0.4 * s, 4 * s, 0.08 * s), 0x9aa0aa, x, 2 * s, z, ry, 0, tilt); this.add(new THREE.BoxGeometry(1.4 * s, 0.2 * s, 0.3 * s), 0x8a6a2a, x + Math.sin(tilt) * -4 * s, 4.1 * s, z, ry, 0, tilt); this.add(new THREE.CylinderGeometry(0.08 * s, 0.08 * s, 1 * s, 6), 0x2a1a1a, x + Math.sin(tilt) * -4.7 * s, 4.7 * s, z, ry, 0, tilt); }
  build() {
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = 115 + (i % 3) * 12; this.add(new THREE.ConeGeometry(22 + (i % 4) * 6, 40 + (i % 5) * 14, 4), 0x1a0a0e, Math.cos(a) * rr, 18, -62 + Math.sin(a) * rr * 1.2); }
    // 插滿地面的劍
    for (let i = 0; i < 70; i++) { const x = (this.r() < 0.5 ? -1 : 1) * (8 + this.r() * 45), z = 58 - this.r() * 175; if (z < -62 && Math.abs(x) < 18) continue; const s = 0.6 + this.r() * 0.9; this.sword(x, z, s, this.r() * 3, (this.r() - 0.5) * 0.4); if (Math.abs(x) < 30) this.collide(x, z, 0.6, 0.6, 0); }
    // 四門：誅仙（紅）、戮仙（橙）、陷仙（藍）、絕仙（紫）牌坊
    [[0xb02a2a, 36], [0xc8702a, -36], [0x2a5ab0, -66]].forEach(([c, z]) => { for (const s of [-1, 1]) { this.box(1.2, 9, 1.2, c, s * 11, 0, z); this.collide(s * 11, z, 1.2, 1.2); } this.box(24, 0.8, 1.4, c, 0, 9, z); this.box(22, 0.4, 1.8, 0x1a0a0a, 0, 9.8, z); });
    for (const s of [-1, 1]) for (let z = -64; z > -120; z -= 4) { this.box(2.4, 5 + ((z * 3) % 3 + 3) % 3, 4.1, 0x2a1a1c, s * 17.2, 0, z - 2); }
    this.gate(0x6a2ab0, 0x1a0a14, 0x8a1a1a);
    // 陣心：四劍位（四色圓陣）
    const A = ARENA_P2, sp = [[-12, -140, 0xff4a4a], [12, -140, 0xffa03a], [-12, -164, 0x4aa0ff], [12, -164, 0xc86aff]];
    for (const [x, z, c] of sp) { this.add(new THREE.RingGeometry(3.6, 4.2, 32).rotateX(-Math.PI / 2), c, x, 0.54, z); this.add(new THREE.CircleGeometry(1.4, 4).rotateX(-Math.PI / 2), c, x, 0.55, z); }
    this.add(new THREE.RingGeometry(1, 1.4, 4).rotateX(-Math.PI / 2), 0xffd34a, A.x, 0.55, A.z, Math.PI / 4);
    this.pillarsRing(12, 0x2a1a1c, 3, A.r - 1.5);
  }
  extras() {
    // 空中盤旋的劍影
    const mat = new THREE.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2.4), mat); const cx = (this.r() - 0.5) * 60, cz = 40 - this.r() * 200, r = 4 + this.r() * 6, ph = this.r() * 6, h = 10 + this.r() * 8; this.root.add(m); this.anims.push((dt, t) => { const a = t * 0.8 + ph; m.position.set(cx + Math.cos(a) * r, h, cz + Math.sin(a) * r); m.rotation.set(Math.PI / 2, 0, -a); m.visible = !this.calmed; }); }
  }
  calm() { super.calm(0x8a5a6a); }
}
