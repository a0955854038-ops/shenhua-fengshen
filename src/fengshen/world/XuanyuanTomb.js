// 第四關地圖「軒轅墳・妖穴」（程序化場景，陰森月夜、濃霧）：
// 荒墳林（土墳、歪斜墓碑、枯樹、紙錢）→ 封印碑林（三座鎮妖碑、碑林、石像）→ 墓道（石翁仲夾道、高牆）→ 軒轅墳門 → 墳前祭壇（Boss 場地：九角星陣、斷柱、青銅鼎）
// 氣氛：鬼火飄盪、螢光粒子、霧氣、紙燈籠；Boss 擊敗後月光轉亮（calm）。
import * as THREE from 'three';
import { WorldBase, colored, rng } from './WorldBase.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOUNDS4 = { minX: -60, maxX: 60, minZ: -186, maxZ: 62 };
export const SPAWN4 = new THREE.Vector3(0, 0, 54);
export const TOMB_PATH = { minZ: -120, maxZ: -62, half: 11 };
export const ALTAR4 = { x: 0, z: -152, r: 22 };
// 墳堆位置（第一、二區：殭屍會從這些墳裡爬出來）
export const GRAVES = [[-12, 44], [11, 40], [-15, 30], [14, 26], [-10, 18], [12, 10], [-14, 4], [9, -2],
  [-18, -16], [18, -20], [-20, -36], [20, -42], [-16, -50], [16, -56], [-6, -20], [6, -44]];

export class XuanyuanTomb extends WorldBase {
  constructor(scene) {
    super(scene, { id: 's4', spawn: SPAWN4, bounds: BOUNDS4 }); this.graves = GRAVES;
    this.sky = new THREE.Color(0x231e30); scene.background = this.sky.clone(); scene.fog = new THREE.Fog(0x2a2438, 18, 110);
    this.hemi = new THREE.HemisphereLight(0x9a9ac8, 0x1a1a14, 0.95); this.root.add(this.hemi);
    const moon = this.moon = new THREE.DirectionalLight(0xb8c0ff, 0.75); moon.position.set(-30, 60, 20); this.root.add(moon);
    this.build(); this.finish(); this.trees(); this.ghostFires(); this.motes(); this.moonDisc();
  }
  grave(x, z, s = 1) { // 土墳＋墓碑
    this.add(new THREE.SphereGeometry(1.3 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a4034, x, 0, z); this.collide(x, z, 2 * s, 2 * s, 0);
    this.box(0.9 * s, 1.3 * s, 0.22, 0x7a7870, x + 0.1, 0, z + 1.35 * s, (x * 7 % 3) * 0.1, (z * 3 % 2) * 0.08);
    this.add(new THREE.PlaneGeometry(0.4, 0.7).rotateX(-Math.PI / 2), 0xd8d0b0, x + 0.6, 0.03, z + 2, x);
  }
  build() {
    const B = BOUNDS4, A = ALTAR4, r = rng(91);
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 90, B.maxZ - B.minZ + 90).rotateX(-Math.PI / 2), 0x2e2e26, 0, 0, (B.maxZ + B.minZ) / 2);
    for (let i = 0; i < 40; i++) this.add(new THREE.CircleGeometry(2 + r() * 4, 8).rotateX(-Math.PI / 2), r() < 0.5 ? 0x3a3a2c : 0x26261e, -50 + r() * 100, 0.01, 55 - r() * 230); // 枯草斑
    // 遠山剪影
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, rr = 120 + (i % 3) * 14; this.add(new THREE.ConeGeometry(22 + (i % 4) * 6, 30 + (i % 5) * 10, 5), 0x1a1824, Math.cos(a) * rr, 12, -62 + Math.sin(a) * rr * 1.2); }
    // 石板小徑（斷續）
    for (let z = 58; z > -122; z -= 2.2) if (r() > 0.15) this.box(2.6 + r() * 0.8, 0.08, 1.6, r() < 0.5 ? 0x5a5850 : 0x4e4c46, (r() - 0.5) * 0.8, 0, z, (r() - 0.5) * 0.3);
    // 荒墳林、封印碑林的墳堆
    for (const [x, z] of GRAVES) this.grave(x, z, 0.85 + r() * 0.35);
    // 碑林：成排的歪斜墓碑
    for (let row = 0; row < 5; row++) for (let k = 0; k < 7; k++) {
      const z = -14 - row * 9 - (k % 2) * 2, x = (k < 3.5 ? -1 : 1) * (26 + (k % 4) * 4) + (r() - 0.5) * 2;
      this.box(1 + r() * 0.5, 1.6 + r() * 1.4, 0.3, r() < 0.3 ? 0x6a6860 : 0x7e7c74, x, 0, z, (r() - 0.5) * 0.4, (r() - 0.5) * 0.25); this.collide(x, z, 1.4, 0.6, 0);
    }
    // 破敗石像（鎮墓獸）
    for (const [x, z, ry] of [[-8, 8, 0.6], [8, -8, -0.6], [-24, -24, 1], [24, -30, -1]]) {
      this.box(1.4, 0.6, 1.4, 0x5a5850, x, 0, z); this.box(0.9, 1.4, 1.3, 0x6e6c64, x, 0.6, z, ry); this.add(new THREE.SphereGeometry(0.5, 8, 6), 0x6e6c64, x + Math.sin(ry) * 0.4, 2.3, z + Math.cos(ry) * 0.4); this.collide(x, z, 1.4, 1.4);
    }
    // 紙燈籠竹竿（裝飾）
    for (const [x, z] of [[-4, 50], [4, 36], [-4, 20], [4, 2], [-4, -30], [4, -58]]) { this.add(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 5), 0x3a2a1a, x, 1.7, z); this.collide(x, z, 0.3, 0.3, 0); }
    // 墓道：高牆＋石翁仲夾道
    const P = TOMB_PATH;
    for (const s of [-1, 1]) {
      for (let z = P.maxZ; z > P.minZ; z -= 4) { const h = 5 + ((z * 5) % 3 + 3) % 3; this.box(3, h, 4.1, s > 0 ? 0x4a4640 : 0x524e48, s * (P.half + 1.5), 0, z - 2); this.box(3.4, 0.4, 4.2, 0x3a3630, s * (P.half + 1.5), h, z - 2); }
      this.boxes.push({ minX: s > 0 ? P.half : -200, maxX: s > 0 ? 200 : -P.half, minZ: P.minZ, maxZ: P.maxZ });
      for (let z = P.maxZ - 6; z > P.minZ + 4; z -= 10) { // 石翁仲（文武石人）
        const x = s * (P.half - 2.2); this.box(1.2, 0.4, 1.2, 0x5e5a52, x, 0, z); this.box(0.8, 1.8, 0.6, 0x76726a, x, 0.4, z); this.box(1.0, 0.5, 0.7, 0x76726a, x, 1.9, z);
        this.add(new THREE.SphereGeometry(0.32, 8, 6), 0x76726a, x, 2.75, z); this.box(0.5, 0.25, 0.5, 0x4a463e, x, 3.0, z); this.collide(x, z, 1.2, 1.2);
      }
    }
    // 軒轅墳門（牌樓式石門，中間通道）
    const gz = P.minZ - 1;
    for (const s of [-1, 1]) { this.box(2.2, 8, 2.2, 0x5a564e, s * 5, 0, gz); this.collide(s * 5, gz, 2.2, 2.2); this.box(5, 6, 2, 0x4a4640, s * 8.5, 0, gz); this.collide(s * 8.5, gz, 5, 2); }
    this.box(14, 1.2, 2.6, 0x3a3630, 0, 8, gz); this.eaves(12, 2.4, 0x2a2622, 0, 9.2, gz, 0x1a1612);
    this.box(4, 1.1, 0.2, 0x6a1a1a, 0, 6.6, gz + 1.15); // 匾額
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 11 : -200, maxX: s > 0 ? 200 : -11, minZ: -128, maxZ: P.minZ });
    // 墳前祭壇
    this.add(new THREE.CylinderGeometry(A.r, A.r + 1.2, 0.5, 48), 0x4a4842, A.x, 0.25, A.z);
    this.add(new THREE.RingGeometry(A.r - 1.2, A.r - 0.6, 48).rotateX(-Math.PI / 2), 0x8a2a3a, A.x, 0.52, A.z);
    for (let k = 0; k < 9; k++) { // 九角星陣（九頭雉雞精）
      const a = k / 9 * Math.PI * 2, b = (k + 4) / 9 * Math.PI * 2, x1 = Math.cos(a) * 12, z1 = Math.sin(a) * 12, x2 = Math.cos(b) * 12, z2 = Math.sin(b) * 12, len = Math.hypot(x2 - x1, z2 - z1);
      this.add(new THREE.PlaneGeometry(0.35, len).rotateX(-Math.PI / 2), 0xb03a4a, A.x + (x1 + x2) / 2, 0.53, A.z + (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1) + Math.PI / 2);
    }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = A.x + Math.cos(a) * (A.r - 3), z = A.z + Math.sin(a) * (A.r - 3), h = k % 3 === 0 ? 2 : 4.5 + (k % 2); this.box(1.3, h, 1.3, 0x5e5a52, x, 0.5, z, 0, k % 3 === 0 ? 0.15 : 0); this.collide(x, z, 1.3, 1.3); }
    this.add(new THREE.CylinderGeometry(1.8, 1.3, 1.8, 12), 0x3a4a3a, A.x, 1.4, A.z - 15); for (const s of [-1, 1]) this.add(new THREE.CylinderGeometry(0.15, 0.15, 1.8, 6), 0x3a4a3a, A.x + s * 0.9, 0.5, A.z - 15); this.collide(A.x, A.z - 15, 3.4, 3.4); // 青銅鼎
    this.add(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a342a, A.x, 0, A.z - 30); // 軒轅大墳
    this.box(4, 4, 0.6, 0x1a1414, A.x, 0, A.z - 21.5); // 墳洞
    const z0 = -128; for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? A.r + 0.5 : -200, maxX: s > 0 ? 200 : -(A.r + 0.5), minZ: -400, maxZ: z0 });
    this.boxes.push({ minX: -200, maxX: 200, minZ: -400, maxZ: A.z - A.r });
  }
  trees() { // 枯樹（實例化）
    const r = rng(37), trunk = new THREE.CylinderGeometry(0.15, 0.35, 4.5, 6).translate(0, 2.25, 0), b1 = new THREE.CylinderGeometry(0.05, 0.12, 2.2, 4).translate(0, 1.1, 0).rotateZ(0.9).translate(0.2, 3.2, 0), b2 = new THREE.CylinderGeometry(0.04, 0.1, 1.8, 4).translate(0, 0.9, 0).rotateZ(-0.8).translate(-0.1, 3.8, 0), b3 = new THREE.CylinderGeometry(0.04, 0.08, 1.4, 4).translate(0, 0.7, 0).rotateX(0.9).translate(0, 4.1, 0);
    const N = 150, im = new THREE.InstancedMesh(mergeGeometries([colored(trunk, 0x2a221c), colored(b1, 0x2a221c), colored(b2, 0x241e18), colored(b3, 0x241e18)]), new THREE.MeshLambertMaterial({ vertexColors: true }), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0, tries = 0;
    while (n < N && tries++ < 5000) {
      const x = -58 + r() * 116, z = 60 - r() * 124; if (Math.abs(x) < 6 || (Math.abs(x) < 24 && GRAVES.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 3.5))) continue;
      if (Math.abs(x) > 22 && Math.abs(x) < 42 && z < -10) continue; // 碑林
      const s = 0.8 + r() * 0.7; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(n++, m);
      if (Math.abs(x) < 26) this.boxes.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 });
    }
    im.count = n; this.root.add(im);
    // 紙燈籠（發光）
    const lan = new THREE.MeshBasicMaterial({ color: 0xf0e8c8 });
    for (const [x, z] of [[-4, 50], [4, 36], [-4, 20], [4, 2], [-4, -30], [4, -58]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 8), lan); l.position.set(x + 0.35, 3.1, z); this.root.add(l); this.anims.push((dt, t) => { l.rotation.z = Math.sin(t * 1.3 + x) * 0.12; }); }
    this.pointLight(0xff8a4a, 1.2, 26, 0, 4, ALTAR4.z - 15); // 鼎火
  }
  ghostFires() { // 鬼火：綠色光球在墳間飄盪
    const r = rng(5), mat = new THREE.MeshBasicMaterial({ color: 0x7affc8, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), geo = new THREE.SphereGeometry(0.22, 8, 6);
    const halo = new THREE.MeshBasicMaterial({ color: 0x3aff9a, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }), hgeo = new THREE.SphereGeometry(0.6, 8, 6);
    for (let i = 0; i < 26; i++) {
      const g = new THREE.Group(), cx = (r() - 0.5) * 70, cz = 56 - r() * 200, ph = r() * 6, sp = 0.3 + r() * 0.5;
      g.add(new THREE.Mesh(geo, mat), new THREE.Mesh(hgeo, halo)); this.root.add(g);
      this.anims.push((dt, t) => { g.position.set(cx + Math.sin(t * sp + ph) * 3, 1.2 + Math.sin(t * 1.7 + ph) * 0.5, cz + Math.cos(t * sp * 0.8 + ph) * 3); g.visible = !this.calmed || i % 3 === 0; });
    }
  }
  motes() { // 霧中浮游的螢光粒子（跟著鏡頭）
    const N = 500, pos = new Float32Array(N * 3), r = rng(17); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 60; pos[i * 3 + 1] = r() * 6; pos[i * 3 + 2] = (r() - 0.5) * 60; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = this.motePts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xa8ffd8, size: 0.12, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); this.root.add(pts);
    this.anims.push((dt, t) => { const c = this.scene.userData.camPos; if (c) pts.position.set(c.x, 0, c.z); pts.rotation.y = t * 0.02; pts.material.opacity = 0.45 + Math.sin(t * 2) * 0.2; });
  }
  moonDisc() { const m = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xd8d0ff, fog: false })); m.position.set(-60, 70, -240); m.lookAt(0, 0, 0); this.root.add(m); this.moonMesh = m; }
  // Boss 擊敗後：妖霧散去、月光轉亮
  calm() { this.calmed = true; this.sky.set(0x3a4060); this.scene.fog.near = 40; this.scene.fog.far = 180; this.scene.fog.color.set(0x3a4060); this.scene.background.copy(this.sky); this.hemi.intensity = 1.3; this.moon.intensity = 1.1; }
}
