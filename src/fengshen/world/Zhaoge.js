// 第五關地圖「朝歌・摘星樓」（程序化場景，烽火夜）：
// 朝歌大街（燃燒的民宅、翻倒的推車、旗幟）→ 午門廣場（紅牆宮門、守門戰）→ 九間殿前（漢白玉御道、金水橋、兩側宮殿）→ 摘星樓前高台（最終 Boss 場地）
// 背景：高聳的摘星樓（多層塔樓、紅燈籠）、滿天火光與飛舞的火星。Boss 擊敗後火勢熄滅、天色破曉（calm）。
import * as THREE from 'three';
import { WorldBase, rng } from './WorldBase.js';

export const BOUNDS5 = { minX: -60, maxX: 60, minZ: -186, maxZ: 62 };
export const SPAWN5 = new THREE.Vector3(0, 0, 56);
export const GATE_Z = -60;
export const TERRACE = { x: 0, z: -152, r: 22 };
const RED = 0x9a2a22, RED2 = 0x7a1e18, GOLD = 0xc89a3a, TILE = 0x3a2a24, JADE = 0xd8d4c8;

export class Zhaoge extends WorldBase {
  constructor(scene) {
    super(scene, { id: 's5', spawn: SPAWN5, bounds: BOUNDS5 });
    this.sky = new THREE.Color(0x3a1a1c); scene.background = this.sky.clone(); scene.fog = new THREE.Fog(0x4a2220, 30, 150);
    this.hemi = new THREE.HemisphereLight(0xffb08a, 0x2a1410, 1.05); this.root.add(this.hemi);
    const key = this.key = new THREE.DirectionalLight(0xff9a6a, 0.8); key.position.set(30, 50, -20); this.root.add(key);
    this.fires = []; this.build(); this.finish(); this.flames(); this.embers(); this.banners();
  }
  house(x, z, w, d, burnt) {
    this.box(w, 3, d, burnt ? 0x4a3a30 : 0x8a6a4a, x, 0, z); this.box(w + 0.2, 0.3, d + 0.2, 0x4a2a1a, x, 0, z);
    if (burnt) this.roof(w + 0.6, d + 0.8, 1.2, 0x1a1414, x + 0.4, 2.4, z, 0, 0.3); else this.eaves(w, d, TILE, x, 3, z);
    this.box(1.2, 2, 0.1, 0x3a2216, x - Math.sign(x) * (w / 2 + 0.05), 0, z, Math.PI / 2); this.collide(x, z, w, d);
    if (burnt || (x * 13 + z) % 3 < 1) this.fires.push([x + (Math.random() - 0.5) * w * 0.5, burnt ? 2.4 : 4.2, z, burnt ? 1.3 : 1]);
  }
  build() {
    const B = BOUNDS5, T = TERRACE, r = rng(73);
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 90, B.maxZ - B.minZ + 90).rotateX(-Math.PI / 2), 0x4a3a32, 0, 0, (B.maxZ + B.minZ) / 2);
    // 大街石板路
    this.add(new THREE.PlaneGeometry(12, 66).rotateX(-Math.PI / 2), 0x6a5e54, 0, 0.02, 28);
    for (let z = 60; z > -2; z -= 3) this.add(new THREE.PlaneGeometry(12, 0.08).rotateX(-Math.PI / 2), 0x4a403a, 0, 0.03, z);
    // 民宅（兩排，部分燒毀）
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 52 - i * 9.5, burnt = (i + (s > 0 ? 1 : 0)) % 2 === 0; this.house(s * (12 + r() * 2), z, 7, 6.5, burnt); }
    // 翻倒的推車、木箱、旗竿
    for (const [x, z, ry] of [[-4, 40, 0.4], [4.5, 24, -0.8], [-3.5, 10, 1.2]]) { this.box(2.2, 0.9, 1.2, 0x6a4a2a, x, 0, z, ry, 0.6); this.add(new THREE.TorusGeometry(0.5, 0.08, 6, 12), 0x3a2a1a, x + 0.8, 0.5, z, ry); this.collide(x, z, 2.2, 1.6); this.fires.push([x, 0.9, z, 0.7]); }
    for (const [x, z] of [[-7, 46], [7, 32], [-7, 16], [6, 4]]) { this.box(1, 1, 1, 0x7a5a3a, x, 0, z, r()); this.box(0.9, 0.9, 0.9, 0x6a4a2a, x + 0.3, 1, z, r()); this.collide(x, z, 1.4, 1.4); }
    // 午門廣場：地磚＋銅香爐、石獅
    this.add(new THREE.PlaneGeometry(70, 56).rotateX(-Math.PI / 2), 0x7a6e64, 0, 0.02, -30);
    for (let x = -34; x <= 34; x += 4) this.add(new THREE.PlaneGeometry(0.08, 56).rotateX(-Math.PI / 2), 0x5a524a, x, 0.03, -30);
    for (const s of [-1, 1]) { this.box(2.2, 1, 3, 0x8a8478, s * 7, 0, GATE_Z + 6); this.add(new THREE.SphereGeometry(0.9, 10, 8), 0x9a948a, s * 7, 1.9, GATE_Z + 6); this.box(1.2, 1.2, 1.4, 0x9a948a, s * 7, 1.6, GATE_Z + 6.8); this.collide(s * 7, GATE_Z + 6, 2.2, 3); } // 石獅
    for (const [x, z] of [[-16, -24], [16, -24], [-16, -42], [16, -42]]) { this.add(new THREE.CylinderGeometry(1, 1.3, 1.6, 8), 0x6a5a3a, x, 0.8, z); this.add(new THREE.CylinderGeometry(1.2, 1.0, 0.4, 8), 0x7a6a4a, x, 1.8, z); this.collide(x, z, 2.4, 2.4); this.fires.push([x, 2.2, z, 0.8]); } // 銅香爐（火盆）
    // 廣場兩側宮牆
    for (const s of [-1, 1]) { this.box(2, 6, 58, RED2, s * 36, 0, -30); this.box(2.6, 0.6, 58.4, TILE, s * 36, 6, -30); this.boxes.push({ minX: s > 0 ? 35 : -200, maxX: s > 0 ? 200 : -35, minZ: -60, maxZ: 0 }); }
    // 午門：紅牆＋城樓（中間門洞 10 寬）
    for (const s of [-1, 1]) { this.box(30, 9, 4, RED, s * 20, 0, GATE_Z); this.box(30.6, 0.7, 4.6, TILE, s * 20, 9, GATE_Z); this.collide(s * 20, GATE_Z, 30, 4); }
    this.box(10, 2.4, 4, RED, 0, 6.6, GATE_Z); this.box(24, 5, 6, RED2, 0, 9, GATE_Z); this.eaves(24, 6, TILE, 0, 14, GATE_Z); this.eaves(16, 4, TILE, 0, 16.4, GATE_Z);
    for (let k = -2; k <= 2; k++) this.box(0.6, 5, 0.6, RED, k * 5, 9, GATE_Z + 3.1);
    this.box(5, 1.4, 0.2, 0x1a1a3a, 0, 11.5, GATE_Z + 3.2); this.box(4.4, 0.9, 0.25, GOLD, 0, 11.75, GATE_Z + 3.25); // 匾額
    // 九間殿前：漢白玉御道、金水河與橋、兩側宮殿
    this.add(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), 0x8a8076, 0, 0.02, -92);
    this.add(new THREE.PlaneGeometry(6, 60).rotateX(-Math.PI / 2), JADE, 0, 0.04, -92);
    this.add(new THREE.PlaneGeometry(80, 5).rotateX(-Math.PI / 2), 0x2a4a5a, 0, 0.03, -74); // 金水河
    for (const x of [-14, 0, 14]) { this.box(5, 0.35, 7, JADE, x, 0, -74); for (const s of [-1, 1]) this.box(0.25, 0.8, 7, JADE, x + s * 2.4, 0.35, -74); }
    for (const [a, b] of [[-200, -16.5], [-11.5, -2.5], [2.5, 11.5], [16.5, 200]]) this.boxes.push({ minX: a, maxX: b, minZ: -76.3, maxZ: -71.7 }); // 河岸不可走（只能走橋）
    for (const s of [-1, 1]) { // 側殿
      this.box(14, 5, 34, RED, s * 30, 0, -96); this.box(14.4, 0.5, 34.4, 0x6a5a4a, s * 30, 0, -96); this.eaves(14, 34, TILE, s * 30, 5, -96); this.collide(s * 30, -96, 14, 34);
      for (let k = 0; k < 6; k++) this.box(0.6, 5, 0.6, RED2, s * 22.6, 0, -82 - k * 5.6);
      for (let k = 0; k < 3; k++) this.fires.push([s * (26 + k * 3), 6.6, -88 - k * 8, 1.2]);
      this.boxes.push({ minX: s > 0 ? 38 : -200, maxX: s > 0 ? 200 : -38, minZ: -128, maxZ: -60 });
    }
    for (const s of [-1, 1]) for (const z of [-86, -110]) { this.box(1, 1, 1, JADE, s * 6, 0, z); this.add(new THREE.CylinderGeometry(0.3, 0.4, 3, 8), JADE, s * 6, 2.5, z); this.add(new THREE.SphereGeometry(0.5, 8, 6), 0xffd88a, s * 6, 4.2, z); this.collide(s * 6, z, 1, 1); } // 宮燈石柱
    // 九間殿台階＋門（通往摘星樓）
    const sz = -120; for (let k = 0; k < 6; k++) this.box(26 - k * 1.2, 0.12 + k * 0.1, 1.4, JADE, 0, 0, sz - k * 1.3);
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 13 : -200, maxX: s > 0 ? 200 : -13, minZ: -130, maxZ: -118 });
    // 摘星樓前高台
    this.add(new THREE.CylinderGeometry(T.r, T.r + 1.5, 0.8, 48), JADE, T.x, 0.4, T.z); this.add(new THREE.CylinderGeometry(T.r + 1.5, T.r + 3, 0.6, 48), 0x9a9286, T.x, -0.1, T.z);
    this.add(new THREE.RingGeometry(T.r - 1.6, T.r - 0.9, 64).rotateX(-Math.PI / 2), GOLD, T.x, 0.82, T.z); this.add(new THREE.RingGeometry(8, 8.5, 48).rotateX(-Math.PI / 2), 0xb03a2a, T.x, 0.82, T.z);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, x = Math.cos(a) * 5, z = Math.sin(a) * 5; this.add(new THREE.CircleGeometry(0.9, 5).rotateX(-Math.PI / 2), 0xd04a3a, T.x + x, 0.83, T.z + z, a); } // 九尾狐紋
    for (let k = 0; k < 12; k++) { if (k === 3) continue; const a = k / 12 * Math.PI * 2, x = T.x + Math.cos(a) * (T.r - 0.4), z = T.z + Math.sin(a) * (T.r - 0.4); this.box(0.5, 1.2, 0.5, JADE, x, 0.8, z); this.add(new THREE.SphereGeometry(0.3, 6, 5), JADE, x, 2.2, z); } // 欄杆柱
    // 摘星樓（背景高塔：五層，每層飛簷＋紅燈籠）
    const tz = T.z - 34;
    this.box(26, 4, 20, 0x8a8076, 0, 0, tz);
    for (let k = 0; k < 5; k++) { const w = 18 - k * 2.6, y = 4 + k * 8; this.box(w, 6, w * 0.8, k % 2 ? RED : RED2, 0, y, tz); this.eaves(w, w * 0.8, TILE, 0, y + 6, tz, GOLD); for (let c = -1; c <= 1; c += 2) this.box(0.4, 6, 0.4, GOLD, c * w / 2, y, tz + w * 0.4); }
    this.add(new THREE.ConeGeometry(1.2, 6, 8), GOLD, 0, 48 + 3, tz); this.add(new THREE.SphereGeometry(0.9, 10, 8), 0xffe08a, 0, 54.5, tz);
    // 遠處城牆與宮殿剪影
    for (let i = 0; i < 20; i++) { const x = -110 + i * 11.5, z = -220 - (i % 3) * 14; this.box(9, 8 + (i % 4) * 3, 8, 0x2a1414, x, 0, z); this.roof(10, 9, 3, 0x1a0e0c, x, 8 + (i % 4) * 3, z); }
    const z0 = -130; for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? T.r + 0.5 : -200, maxX: s > 0 ? 200 : -(T.r + 0.5), minZ: -400, maxZ: z0 });
    this.boxes.push({ minX: -200, maxX: 200, minZ: -400, maxZ: T.z - T.r });
  }
  flames() { // 火焰：三層錐體閃爍＋點光源（少量）
    const mats = [0xff5a1a, 0xff9a2a, 0xffe08a].map((c, i) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: [0.7, 0.6, 0.8][i], blending: THREE.AdditiveBlending, depthWrite: false }));
    const geo = new THREE.ConeGeometry(1, 1, 8, 1, true).translate(0, 0.5, 0);
    this.fireMeshes = [];
    this.fires.forEach(([x, y, z, s], i) => {
      const g = new THREE.Group(); g.position.set(x, y, z); this.root.add(g);
      const parts = [[0.7, 2.2], [0.5, 1.6], [0.25, 1.0]].map(([r, h], k) => { const m = new THREE.Mesh(geo, mats[k]); m.scale.set(r * s, h * s, r * s); g.add(m); return m; });
      this.fireMeshes.push(g);
      this.anims.push((dt, t) => { g.visible = !this.calmed; parts.forEach((m, k) => { m.scale.y = [2.2, 1.6, 1.0][k] * s * (0.85 + Math.sin(t * (9 + k * 3) + i) * 0.15 + Math.random() * 0.08); m.rotation.y += dt * (1 + k); }); });
    });
    this.lights = [[0, 5, 40], [0, 5, 10], [0, 6, -30], [0, 8, -95]].map(([x, y, z]) => this.pointLight(0xff7a3a, 1.4, 34, x, y, z));
    this.anims.push((dt, t) => { this.lights.forEach((l, i) => { l.intensity = this.calmed ? 0 : 1.3 + Math.sin(t * 7 + i * 2) * 0.25 + Math.random() * 0.15; }); });
  }
  embers() { // 漫天火星（跟著鏡頭往上飄）
    const N = 700, pos = new Float32Array(N * 3), r = rng(29); for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 70; pos[i * 3 + 1] = r() * 22; pos[i * 3 + 2] = (r() - 0.5) * 70; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = this.emberPts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffa04a, size: 0.16, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); this.root.add(pts);
    this.anims.push((dt, t) => {
      const c = this.scene.userData.camPos; if (c) pts.position.set(c.x, 0, c.z); pts.visible = !this.calmed;
      const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.array[i * 3 + 1] + dt * (1.5 + (i % 5) * 0.4); a.array[i * 3] += Math.sin(t + i) * dt * 0.6; if (y > 22) y -= 22; a.array[i * 3 + 1] = y; } a.needsUpdate = true;
    });
  }
  banners() { // 商朝旗幟（隨風飄動）
    const mat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide }), mark = new THREE.MeshBasicMaterial({ color: 0xc89a3a, side: THREE.DoubleSide });
    for (const [x, z] of [[-6, 30], [6, 18], [-26, -10], [26, -10], [-10, -56], [10, -56]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 6, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1a })); pole.position.set(x, 3, z); this.root.add(pole); this.boxes.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 });
      const flag = new THREE.Group(); flag.position.set(x, 5.2, z); this.root.add(flag);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0, 6, 1).translate(0.8, 0, 0), mat); flag.add(cloth); const m = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), mark); m.position.set(0.8, 0, 0.01); flag.add(m);
      const p = cloth.geometry.attributes.position, base = p.array.slice();
      this.anims.push((dt, t) => { for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.array[i * 3 + 2] = Math.sin(t * 4 + bx * 2 + x) * 0.18 * bx; } p.needsUpdate = true; flag.rotation.y = Math.sin(t * 0.7 + z) * 0.3; });
    }
  }
  // 最終 Boss 擊敗後：火熄、天色破曉
  calm() { this.calmed = true; this.sky.set(0xd8a08a); this.scene.background.copy(this.sky); this.scene.fog.color.set(0xd8a08a); this.scene.fog.near = 50; this.scene.fog.far = 200; this.hemi.color.set(0xffe0c8); this.hemi.intensity = 1.3; this.key.color.set(0xffd8b0); this.key.intensity = 1.1; }
}
