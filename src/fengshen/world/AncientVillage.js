// 古代村落入口＋石橋＋牌樓＋神殿前廣場；延伸：西側竹林、東側荷花池、神殿後山道與天壇祭壇（程序化佔位場景，正式模型核實授權後替換）
// 所有靜態物件烘焙頂點色後合併成單一網格（1 個 draw call）；樹木用 InstancedMesh。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOUNDS = { minX: -82, maxX: 82, minZ: -178, maxZ: 62 };
export const SPAWN = new THREE.Vector3(0, 0, 50);
export const STREAM = { z: -20, half: 3.2 };   // 溪流（只能走石橋）
export const BRIDGE = { half: 2.6 };
export const BRIDGES = [0, -52, 52];         // 石橋（中）、竹林木橋（西）、荷池木橋（東）
export const ALTAR = { x: 0, z: -142, r: 22 }; // 天壇祭壇（之後的 Boss 場地）
export const POND = { x: 54, z: -6, r: 15 };
export const BAMBOO = { minX: -78, maxX: -34, minZ: -42, maxZ: 44 };

const _c = new THREE.Color();
function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv');
  _c.set(color); const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}

export class AncientVillage {
  constructor(scene) {
    this.scene = scene; this.parts = []; this.boxes = []; // boxes：碰撞 AABB {minX,maxX,minZ,maxZ}
    this.root = new THREE.Group(); scene.add(this.root); // 所有物件放在 root，換關時 dispose 整組移除
    this.id = 's1'; this.spawn = SPAWN; this.bounds = BOUNDS;
    scene.background = new THREE.Color(0x9fb4c4); scene.fog = new THREE.Fog(0x9fb4c4, 55, 190);
    this.root.add(new THREE.HemisphereLight(0xfff1dc, 0x4a5638, 1.25));
    const sun = this.sun = new THREE.DirectionalLight(0xffe0b0, 1.5); sun.position.set(30, 50, 20); this.root.add(sun);
    this.build();
    const geo = mergeGeometries(this.parts, false); this.parts = null;
    this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); this.root.add(this.mesh);
    this.trees();
    // 溪水（獨立材質，微微流動）
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.maxX - BOUNDS.minX + 40, STREAM.half * 2), new THREE.MeshLambertMaterial({ color: 0x3f7fa8, transparent: true, opacity: 0.85 }));
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(0, 0.05, STREAM.z); this.root.add(this.water);
  }
  add(geo, color, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = colored(geo, color); const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m); this.parts.push(g);
  }
  box(w, h, d, color, x, y, z, ry = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry); }
  collide(x, z, w, d, pad = 0.2) { this.boxes.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad }); }
  // 坡屋頂：三角柱＋翹起的屋脊
  roof(w, d, h, color, x, y, z, ry = 0) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); // 三角柱沿 X 軸、尖端朝上（y：-0.5～1）
    g.scale(w, h, d * 0.62); this.add(g, color, x, y + h * 0.5, z, ry);
    this.add(new THREE.BoxGeometry(w + 0.4, 0.22, 0.3), 0x1e2228, x, y + h * 1.5, z, ry); // 屋脊
  }

  build() {
    const B = BOUNDS;
    // 地面、外圍山丘
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 80, B.maxZ - B.minZ + 80).rotateX(-Math.PI / 2), 0x5c7a45, 0, 0, (B.maxZ + B.minZ) / 2);
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; const r = 125 + (i % 3) * 14; this.add(new THREE.ConeGeometry(22 + (i % 4) * 6, 28 + (i % 5) * 8, 6), i % 2 ? 0x4c6a40 : 0x56704a, Math.cos(a) * r * 0.95, 10, -58 + Math.sin(a) * r * 1.1); }
    // 黃土路：村口 → 石橋 → 牌樓 → 廣場
    this.add(new THREE.PlaneGeometry(5, 70).rotateX(-Math.PI / 2), 0xa48a62, 0, 0.02, 22);
    this.add(new THREE.PlaneGeometry(5, 26).rotateX(-Math.PI / 2), 0xa48a62, 0, 0.02, -34);
    // 溪岸
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 40, 1.2).rotateX(-Math.PI / 2), 0x7d6f58, 0, 0.03, STREAM.z - STREAM.half - 0.5);
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 40, 1.2).rotateX(-Math.PI / 2), 0x7d6f58, 0, 0.03, STREAM.z + STREAM.half + 0.5);
    { const xs = [...BRIDGES].sort((a, b) => a - b); let from = -999; for (const bx of xs) { this.boxes.push({ minX: from, maxX: bx - BRIDGE.half, minZ: STREAM.z - STREAM.half, maxZ: STREAM.z + STREAM.half }); from = bx + BRIDGE.half; } this.boxes.push({ minX: from, maxX: 999, minZ: STREAM.z - STREAM.half, maxZ: STREAM.z + STREAM.half }); }
    for (const bx of [-52, 52]) this.woodBridge(bx);
    // 石橋（略拱）＋欄杆
    for (let i = 0; i < 7; i++) { const z = STREAM.z - STREAM.half - 0.8 + i * ((STREAM.half * 2 + 1.6) / 6); const y = Math.sin((i / 6) * Math.PI) * 0.5; this.box(BRIDGE.half * 2 + 0.6, 0.35, 1.4, 0x9a958c, 0, y, z); }
    for (const s of [-1, 1]) { this.box(0.3, 0.8, STREAM.half * 2 + 2, 0x8a857c, s * (BRIDGE.half + 0.2), 0.35, STREAM.z); for (const zz of [-1, 0, 1]) this.box(0.45, 1.3, 0.45, 0x7f7a72, s * (BRIDGE.half + 0.2), 0.3, STREAM.z + zz * (STREAM.half + 0.6)); }
    // 村屋：路兩側（白牆、紅柱、黛瓦）
    const houses = [[-11, 40, 0], [11, 38, Math.PI], [-12, 26, 0], [12, 22, Math.PI], [-11, 9, 0], [12, 6, Math.PI], [-20, 32, 0.2], [21, 15, Math.PI - 0.2]];
    houses.forEach(([x, z, ry], i) => this.house(x, z, ry, 7 + (i % 2) * 1.5, 5.5));
    // 村口小牌坊、籬笆、水缸
    this.gate(0, 46, 0.7, 0x8a3a2a);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { this.box(0.18, 1.1, 2.2, 0x7a5a3a, s * (5.5 + (i % 2) * 0.1), 0, 44 - i * 2.4); }
    for (const [x, z] of [[-6, 30], [6.5, 16], [-6.5, 4]]) { this.add(new THREE.CylinderGeometry(0.7, 0.55, 0.9, 10), 0x5a4a3a, x, 0.45, z); this.collide(x, z, 1.4, 1.4); }
    // 牌樓（橋後）
    this.gate(0, -30, 1, 0xa8302a);
    // 神殿前廣場：石板圓場、香爐、石燈籠
    this.add(new THREE.CylinderGeometry(19, 19, 0.12, 40), 0x8e877c, 0, 0.06, -52);
    this.add(new THREE.CylinderGeometry(1.3, 1.0, 1.2, 8), 0x3b3a36, 0, 0.6, -52); this.add(new THREE.CylinderGeometry(1.6, 1.6, 0.25, 8), 0x2e2d2a, 0, 1.3, -52); this.collide(0, -52, 2.8, 2.8);
    for (const [x, z] of [[-10, -40], [10, -40], [-14, -52], [14, -52], [-10, -64], [10, -64]]) this.lantern(x, z);
    // 神殿：三層台基、柱廊、重簷
    const tz = -78;
    this.box(30, 0.8, 16, 0xb8b0a2, 0, 0, tz); this.box(26, 0.8, 13, 0xc4bcae, 0, 0.8, tz); this.box(22, 0.8, 10, 0xd0c8ba, 0, 1.6, tz);
    for (let i = 0; i < 4; i++) this.box(6, 0.4, 1, 0xc8c0b2, 0, i * 0.6, tz + 8.5 - i * 0.5); // 前階
    this.box(18, 6, 7, 0xe6ddcc, 0, 2.4, tz - 0.5);
    for (let i = 0; i < 6; i++) this.add(new THREE.CylinderGeometry(0.4, 0.45, 6, 10), 0xa32b24, -8.5 + i * 3.4, 5.4, tz + 3.6);
    this.box(20, 0.6, 9, 0x8a3a2a, 0, 8.4, tz);
    this.roof(22, 11, 3.2, 0x2c3440, 0, 9, tz); this.roof(14, 7, 2.4, 0x2c3440, 0, 12, tz);
    this.box(3.2, 1.4, 0.3, 0xd9a441, 0, 7.6, tz + 3.9); // 匾額
    this.collide(0, tz, 30, 16);
    // 廣場兩側矮牆
    for (const s of [-1, 1]) { this.box(1, 2, 26, 0xc9c0b0, s * 22, 0, -56); this.box(1.4, 0.4, 26.4, 0x2c3440, s * 22, 2, -56); this.collide(s * 22, -56, 1, 26); }
    this.bambooShrine(); this.lotusPond(); this.northPath();
  }
  // ---- 延伸區域 ----
  woodBridge(x) {
    for (let i = 0; i < 9; i++) this.box(BRIDGE.half * 2, 0.22, 0.75, i % 2 ? 0x8a6a48 : 0x7a5c3e, x, 0.15, STREAM.z - STREAM.half - 0.6 + i * ((STREAM.half * 2 + 1.2) / 8));
    for (const s of [-1, 1]) this.box(0.18, 0.9, STREAM.half * 2 + 1.4, 0x5a4030, x + s * (BRIDGE.half - 0.1), 0.2, STREAM.z);
  }
  // 西側竹林：小神祠與石徑（竹子在 trees() 用 InstancedMesh）
  bambooShrine() {
    this.add(new THREE.PlaneGeometry(3, 46).rotateX(-Math.PI / 2), 0x8f7f62, -52, 0.025, 0);
    this.add(new THREE.PlaneGeometry(22, 3).rotateX(-Math.PI / 2), 0x8f7f62, -41, 0.025, 30);
    this.box(6, 0.5, 5, 0xb0a898, -52, 0, -2); this.box(4.4, 3, 3.4, 0x9a3a2a, -52, 0.5, -3); this.roof(5.6, 4.8, 1.4, 0x2c3440, -52, 3.5, -3);
    this.box(1.2, 0.8, 0.6, 0xd9a441, -52, 1.6, -1.25); this.collide(-52, -2.5, 6, 5);
    for (const [x, z] of [[-48, 4], [-56, 4]]) this.lantern(x, z);
  }
  // 東側荷花池：淺水（可走）、蓮葉、湖心亭、曲橋
  lotusPond() {
    this.add(new THREE.CylinderGeometry(POND.r + 1, POND.r + 1, 0.14, 40), 0x8a8274, POND.x, 0.02, POND.z);
    const water = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 40), new THREE.MeshLambertMaterial({ color: 0x4a8a8a, transparent: true, opacity: 0.85 }));
    water.rotation.x = -Math.PI / 2; water.position.set(POND.x, 0.11, POND.z); this.root.add(water);
    let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 4 + rnd() * (POND.r - 5); const x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r; this.add(new THREE.CylinderGeometry(0.6 + rnd() * 0.4, 0.6, 0.04, 8), 0x3f7a3a, x, 0.14, z); if (i % 4 === 0) this.add(new THREE.ConeGeometry(0.22, 0.4, 6), 0xf0a0c0, x, 0.35, z); }
    // 湖心亭
    const px = POND.x, pz = POND.z; this.add(new THREE.CylinderGeometry(3.4, 3.6, 0.5, 6), 0xc8c0b0, px, 0.25, pz);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.add(new THREE.CylinderGeometry(0.16, 0.16, 3, 8), 0xa32b24, px + Math.cos(a) * 2.8, 2, pz + Math.sin(a) * 2.8); }
    this.add(new THREE.ConeGeometry(4.4, 2.2, 6), 0x2c3440, px, 4.6, pz); this.add(new THREE.SphereGeometry(0.3, 8, 6), 0xd9a441, px, 5.8, pz);
    // 曲橋（從西岸到湖心）
    for (let i = 0; i < 4; i++) { const x = px - POND.r - 1 + i * 3.2, z = pz + (i % 2 ? 1.2 : -1.2); this.box(3.6, 0.3, 1.6, 0xb8b0a2, x, 0.12, z, (i % 2 ? 1 : -1) * 0.4); }
    this.add(new THREE.PlaneGeometry(18, 3).rotateX(-Math.PI / 2), 0xa48a62, 28, 0.025, -6);
  }
  // 神殿後山道：第二座牌樓、石階、天壇祭壇（圓形高台、四座龍柱、中央祭台）
  northPath() {
    for (const s of [-1, 1]) this.add(new THREE.PlaneGeometry(4, 20).rotateX(-Math.PI / 2), 0xa48a62, s * 19, 0.025, -88);
    this.add(new THREE.PlaneGeometry(42, 4).rotateX(-Math.PI / 2), 0xa48a62, 0, 0.025, -99);
    this.add(new THREE.PlaneGeometry(5, 18).rotateX(-Math.PI / 2), 0x9a958c, 0, 0.03, -110);
    for (let i = 0; i < 8; i++) this.box(7, 0.18, 1.2, 0xb8b0a2, 0, 0, -103 - i * 1.8);
    this.gate(0, -104, 0.9, 0x6a2a6a);
    const A = ALTAR;
    this.add(new THREE.CylinderGeometry(A.r, A.r + 1.2, 0.6, 48), 0xc8c0b0, A.x, 0.3, A.z);
    this.add(new THREE.CylinderGeometry(A.r - 1, A.r - 1, 0.62, 48), 0xd8d0c0, A.x, 0.31, A.z);
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.97 && Math.cos(a) > -0.2) continue; this.box(0.4, 1.1, 2.2, 0xe8e0d0, A.x + Math.cos(a) * (A.r + 0.6), 0.2, A.z + Math.sin(a) * (A.r + 0.6), -a); }
    for (const [dx, dz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      this.add(new THREE.CylinderGeometry(0.8, 0.9, 10, 10), 0xa32b24, A.x + dx, 5.6, A.z + dz);
      this.add(new THREE.TorusGeometry(0.95, 0.18, 6, 16), 0xd9a441, A.x + dx, 8.5, A.z + dz, 0, Math.PI / 2);
      this.add(new THREE.BoxGeometry(1.4, 1.4, 1.4), 0xffc37a, A.x + dx, 11.3, A.z + dz); this.collide(A.x + dx, A.z + dz, 2, 2);
    }
    this.add(new THREE.CylinderGeometry(3.4, 4, 1.4, 8), 0x8a8274, A.x, 1.1, A.z); this.add(new THREE.CylinderGeometry(1.2, 1.4, 1.2, 8), 0x3b3a36, A.x, 2.4, A.z);
    this.collide(A.x, A.z, 7, 7);
  }

  house(x, z, ry, w, d) {
    const h = 3.6; const c = Math.cos(ry), s = Math.sin(ry);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    this.box(w, h, d, 0xe8e0d0, x, 0, z, ry);
    this.box(w + 0.1, 0.5, d + 0.1, 0x5a4636, x, 0, z, ry); // 牆基
    for (const [lx, lz] of [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]]) { const [px, pz] = P(lx, lz); this.add(new THREE.CylinderGeometry(0.22, 0.22, h, 8), 0x8a2f26, px, h / 2, pz); }
    const [dx, dz] = P(0, d / 2 + 0.02); this.box(1.2, 2.2, 0.1, 0x5a3a24, dx, 0, dz, ry); // 門
    for (const lx of [-w / 3, w / 3]) { const [wx, wz] = P(lx, d / 2 + 0.02); this.box(1.1, 0.9, 0.1, 0x3a2a1e, wx, 1.6, wz, ry); }
    this.roof(w + 1.4, d + 1.6, 2.0, 0x353c46, x, h, z, ry);
    const aw = Math.abs(w * c) + Math.abs(d * s), ad = Math.abs(w * s) + Math.abs(d * c); this.collide(x, z, aw, ad);
  }
  gate(x, z, k, color) {
    for (const px of [-6, -2, 2, 6]) { const tall = Math.abs(px) === 2; const h = (tall ? 9 : 7) * k; this.add(new THREE.CylinderGeometry(0.45 * k, 0.5 * k, h, 10), color, x + px * k, h / 2, z); this.collide(x + px * k, z, 1.1 * k, 1.1 * k, 0.1); }
    this.box(13 * k, 0.7 * k, 0.8 * k, color, x, 6.1 * k, z); this.box(5.2 * k, 0.7 * k, 0.8 * k, color, x, 8.1 * k, z);
    this.box(2.4 * k, 1.1 * k, 0.9 * k, 0xd9a441, x, 6.9 * k, z);
    this.roof(14 * k, 2.4 * k, 1.1 * k, 0x2b3440, x, 7.0 * k, z); this.roof(6.4 * k, 2.2 * k, 1.0 * k, 0x2b3440, x, 9.0 * k, z);
  }
  lantern(x, z) {
    this.add(new THREE.CylinderGeometry(0.45, 0.65, 1.5, 6), 0x9a948a, x, 0.75, z);
    this.add(new THREE.BoxGeometry(0.95, 0.9, 0.95), 0xffc37a, x, 1.95, z);
    this.add(new THREE.ConeGeometry(0.85, 0.6, 4), 0x6e6a62, x, 2.7, z, Math.PI / 4);
    this.collide(x, z, 1.2, 1.2);
  }
  trees() {
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    // 松樹：避開村路、廣場、神殿、竹林、荷池、山道與祭壇
    const blocked = (x, z) => (Math.abs(x) < 28 && z > -100) || (Math.abs(z - STREAM.z) < STREAM.half + 1.5) ||
      (x > BAMBOO.minX - 2 && x < BAMBOO.maxX + 2 && z > BAMBOO.minZ - 2 && z < BAMBOO.maxZ + 2) ||
      Math.hypot(x - POND.x, z - POND.z) < POND.r + 4 || Math.hypot(x - ALTAR.x, z - ALTAR.z) < ALTAR.r + 5 || (Math.abs(x) < 8 && z < -95) || (Math.abs(z + 99) < 4) || (x > 18 && x < 40 && Math.abs(z + 6) < 3);
    const N = 150, trunk = new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6).translate(0, 0.8, 0), crown = new THREE.ConeGeometry(1.6, 4.2, 7).translate(0, 3.6, 0);
    const im = new THREE.InstancedMesh(mergeGeometries([colored(trunk, 0x5a4030), colored(crown, 0x3f6b3a)]), new THREE.MeshLambertMaterial({ vertexColors: true }), N); let n = 0, tries = 0;
    while (n < N && tries++ < 5000) {
      const x = BOUNDS.minX + rnd() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + rnd() * (BOUNDS.maxZ - BOUNDS.minZ);
      if (blocked(x, z)) continue;
      const s = 0.8 + rnd() * 0.7; m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(n++, m);
      this.boxes.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 });
    }
    im.count = n; this.root.add(im);
    // 竹林：細高竹叢（每叢 1 個碰撞盒）
    const B = BAMBOO, NB = 260, stalk = new THREE.CylinderGeometry(0.07, 0.09, 7, 5).translate(0, 3.5, 0), leaf = new THREE.ConeGeometry(0.7, 2.4, 5).translate(0, 6.6, 0);
    const bm = new THREE.InstancedMesh(mergeGeometries([colored(stalk, 0x7aa04a), colored(leaf, 0x4f8a3a)]), new THREE.MeshLambertMaterial({ vertexColors: true }), NB); let nb = 0; tries = 0;
    while (nb < NB && tries++ < 8000) {
      const cx = B.minX + rnd() * (B.maxX - B.minX), cz = B.minZ + rnd() * (B.maxZ - B.minZ);
      if (Math.abs(cx + 52) < 3 || (Math.abs(cz - 30) < 3 && cx > -52) || Math.hypot(cx + 52, cz + 2) < 7 || Math.abs(cz - STREAM.z) < STREAM.half + 1) continue;
      for (let k = 0; k < 4 && nb < NB; k++) { const x = cx + (rnd() - 0.5) * 1.4, z = cz + (rnd() - 0.5) * 1.4, s = 0.75 + rnd() * 0.5; q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (rnd() - 0.5) * 0.12); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, s, 1)); bm.setMatrixAt(nb++, m); }
      this.boxes.push({ minX: cx - 0.7, maxX: cx + 0.7, minZ: cz - 0.7, maxZ: cz + 0.7 });
    }
    bm.count = nb; this.root.add(bm);
  }
  // 圓形角色 vs AABB／邊界：把位置推出障礙
  resolve(p, r) {
    p.x = Math.min(BOUNDS.maxX - r, Math.max(BOUNDS.minX + r, p.x)); p.z = Math.min(BOUNDS.maxZ - r, Math.max(BOUNDS.minZ + r, p.z));
    for (const b of this.boxes) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { // 中心在盒內：往最近的邊推
        const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb);
        if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r;
      }
    }
    return p;
  }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  update(dt, t) { this.water.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.05; }
}
