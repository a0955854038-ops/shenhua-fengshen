// 第二關地圖「陳塘關・東海之濱」（程序化場景）：
// 北端陳塘關城牆與城門（出生點在城內）→ 市集街道 → 沙灘（漁船、漁網架、礁石）→ 海上石棧道 → 海上祭台（Boss 場地）＋龍宮海門
// 海面不可行走（碰撞盒）；所有靜態物件烘焙頂點色合併成單一網格；海浪用低解析度平面頂點起伏。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOUNDS2 = { minX: -70, maxX: 70, minZ: -182, maxZ: 62 };
export const SPAWN2 = new THREE.Vector3(0, 0, 54);
export const WALL_Z = 46;                          // 陳塘關城牆
export const SHORE_Z = -58;                        // 海岸線（以南是海）
export const CAUSEWAY = { half: 4, minZ: -124 };   // 海上石棧道（x ±4）
export const PLATFORM = { x: 0, z: -146, half: 21 }; // 海上祭台（方形，Boss 場地）
export const SEA_GATE_Z = -172;                    // 龍宮海門

const _c = new THREE.Color();
function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g.attributes.uv) g.deleteAttribute('uv');
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}

export class EastSeaCoast {
  constructor(scene) {
    this.scene = scene; this.parts = []; this.boxes = []; this.id = 's2'; this.spawn = SPAWN2; this.bounds = BOUNDS2;
    this.root = new THREE.Group(); scene.add(this.root);
    scene.background = new THREE.Color(0xa9cfe6); scene.fog = new THREE.Fog(0xa9cfe6, 60, 210);
    this.root.add(new THREE.HemisphereLight(0xf4f8ff, 0x6a7a6a, 1.3));
    const sun = new THREE.DirectionalLight(0xfff0d0, 1.55); sun.position.set(-30, 60, 10); this.root.add(sun);
    this.build();
    this.mesh = new THREE.Mesh(mergeGeometries(this.parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })); this.parts = null; this.root.add(this.mesh);
    this.buildSea();
    this.seaCollision();
  }
  add(geo, color, x, y, z, ry = 0, rx = 0, rz = 0) { const g = colored(geo, color); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); this.parts.push(g); }
  box(w, h, d, color, x, y, z, ry = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry); }
  collide(x, z, w, d, pad = 0.2) { this.boxes.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad }); }
  roof(w, d, h, color, x, y, z, ry = 0) { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(w, h, d * 0.62); this.add(g, color, x, y + h * 0.5, z, ry); this.add(new THREE.BoxGeometry(w + 0.4, 0.22, 0.3), 0x1e2228, x, y + h * 1.5, z, ry); }
  house(x, z, w, d, ry, wall = 0xe6dccb, roof = 0x3a3f4a) {
    this.box(w, 3.2, d, wall, x, 0, z, ry); this.box(w + 0.3, 0.3, d + 0.3, 0x6a3a28, x, 3.0, z, ry); this.roof(w + 1.4, d + 1.6, 1.6, roof, x, 3.2, z, ry);
    const fx = Math.sin(ry) * (d / 2 + 0.02), fz = Math.cos(ry) * (d / 2 + 0.02); this.box(1.3, 2.2, 0.08, 0x5a2c1e, x + fx, 0, z + fz, ry);
    const sw = Math.abs(Math.sin(ry)) > 0.5; this.collide(x, z, sw ? d : w, sw ? w : d);
  }
  stall(x, z, color) { // 市集攤位：木桌＋布棚＋貨物
    this.box(2.6, 0.9, 1.3, 0x7a5232, x, 0, z); this.collide(x, z, 2.6, 1.3);
    for (const s of [-1, 1]) for (const t of [-1, 1]) this.box(0.1, 2.4, 0.1, 0x5a3a22, x + s * 1.2, 0, z + t * 0.6);
    this.add(new THREE.BoxGeometry(3.0, 0.08, 1.8), color, x, 2.45, z, 0, 0.15);
    for (let k = 0; k < 3; k++) this.add(new THREE.SphereGeometry(0.22, 6, 5), [0xd8a040, 0x9ac060, 0xc85a3a][k], x - 0.7 + k * 0.7, 1.05, z);
  }
  build() {
    const B = BOUNDS2;
    // 陸地（城內＋市集草地）與沙灘
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 80, 130).rotateX(-Math.PI / 2), 0x6c8a52, 0, 0, 20);
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 80, 60).rotateX(-Math.PI / 2), 0xe2cf9a, 0, 0.01, -28);
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 80, 6).rotateX(-Math.PI / 2), 0xcdb886, 0, 0.015, SHORE_Z + 2); // 濕沙
    // 遠山
    for (let i = 0; i < 18; i++) { const a = Math.PI * (0.05 + i / 17 * 0.9), r = 120; this.add(new THREE.ConeGeometry(26 + (i % 3) * 8, 34 + (i % 4) * 9, 6), i % 2 ? 0x587a4a : 0x627f52, Math.cos(a) * r * 1.2, 12, 40 + Math.sin(a) * 70); }
    // 陳塘關城牆＋城門樓（中間城門洞 |x|<3.5）
    for (const s of [-1, 1]) {
      const w = 70 - 3.5, cx = s * (3.5 + w / 2); this.box(w, 7, 3, 0x8a8478, cx, 0, WALL_Z); this.collide(cx, WALL_Z, w, 3);
      for (let k = 0; k < 22; k++) this.box(1.4, 1.1, 3.2, 0x7a7468, s * (5 + k * 3), 7, WALL_Z); // 垛口
      this.box(2.2, 9, 3.6, 0x7a7468, s * 4.6, 0, WALL_Z); // 門柱
    }
    this.box(11.4, 1.6, 3.8, 0x7a7468, 0, 7, WALL_Z); // 門楣
    this.box(9, 3, 4.4, 0xa03028, 0, 8.6, WALL_Z); this.roof(12, 6.5, 2.4, 0x2e3440, 0, 11.6, WALL_Z); // 城門樓
    this.box(3.6, 1.0, 0.2, 0x1a1a1a, 0, 7.2, WALL_Z + 2.0); this.box(3.2, 0.7, 0.1, 0xd8b04a, 0, 7.35, WALL_Z + 2.12); // 匾額
    // 城內：兩側屋舍
    for (const s of [-1, 1]) { this.house(s * 12, 56, 7, 5, 0); this.house(s * 24, 54, 8, 6, 0, 0xddd2bf); }
    // 石板街道（城門 → 市集 → 沙灘）
    this.add(new THREE.PlaneGeometry(6, 62).rotateX(-Math.PI / 2), 0xa8a090, 0, 0.02, 14);
    for (let z = 42; z > -10; z -= 2.2) this.add(new THREE.PlaneGeometry(6, 0.08).rotateX(-Math.PI / 2), 0x8a8274, 0, 0.025, z);
    // 市集：兩排屋舍（店面朝街）、攤位、燈籠柱
    for (let i = 0; i < 4; i++) { const z = 36 - i * 10; for (const s of [-1, 1]) this.house(s * 13, z, 6, 7, s > 0 ? -Math.PI / 2 : Math.PI / 2, i % 2 ? 0xe6dccb : 0xd9cdb4, i % 2 ? 0x3a3f4a : 0x4a3a34); }
    for (const [x, z, c] of [[-6, 30, 0xc04030], [6, 24, 0x3a7ab0], [-6, 16, 0xd8a040], [6, 10, 0xc04030], [-6, 4, 0x3a8a5a]]) this.stall(x, z, c);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 40 - i * 8; this.box(0.16, 3.4, 0.16, 0x4a2a1e, s * 3.6, 0, z); this.add(new THREE.SphereGeometry(0.3, 8, 6), 0xff5a3a, s * 3.6, 3.2, z); this.collide(s * 3.6, z, 0.3, 0.3, 0.05); }
    // 碼頭木棧＋漁船（東西兩側）
    for (const s of [-1, 1]) {
      this.box(8, 0.4, 22, 0x8a6a48, s * 30, 0, SHORE_Z - 8); // 木棧
      for (let k = 0; k < 6; k++) this.box(0.4, 1.4, 0.4, 0x5a3a22, s * (26.3 + (k % 2) * 7.4), -0.8, SHORE_Z - 1 - Math.floor(k / 2) * 8);
      this.boat(s * 38, SHORE_Z - 6, s * 0.3); this.boat(s * 20, -40, 1.2 * s, true); // 海上與沙灘上的漁船
    }
    // 沙灘：礁石、漁網架、翻倒的船、木桶
    let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) {
      const x = (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 52), z = -6 - rnd() * 48; if (Math.abs(x) < 9) continue;
      const r = 0.6 + rnd() * 1.6; this.add(new THREE.DodecahedronGeometry(r, 0), rnd() < 0.5 ? 0x7a756a : 0x8a8478, x, r * 0.4, z, rnd() * 3, rnd(), 0); this.collide(x, z, r * 1.5, r * 1.5, 0);
    }
    for (const [x, z] of [[-16, -14], [17, -20], [-24, -34], [22, -44]]) { // 漁網架
      for (const s of [-1, 1]) this.box(0.15, 2.4, 0.15, 0x5a3a22, x + s * 1.6, 0, z);
      this.add(new THREE.PlaneGeometry(3.2, 1.8), 0x7a8a7a, x, 1.4, z, 0); this.collide(x, z, 3.4, 0.4);
    }
    for (const [x, z] of [[-10, -26], [12, -8], [-30, -12], [32, -28], [8, -50]]) { this.add(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 10), 0x7a5232, x, 0.45, z); this.collide(x, z, 0.9, 0.9, 0.05); }
    // 海上石棧道（x ±4）：石板＋欄杆柱＋燈籠
    const L = SHORE_Z - CAUSEWAY.minZ;
    this.box(CAUSEWAY.half * 2, 0.5, L + 2, 0x9a9488, 0, -0.3, SHORE_Z - L / 2);
    for (let z = SHORE_Z - 2; z > CAUSEWAY.minZ; z -= 6) for (const s of [-1, 1]) { this.box(0.4, 1.3, 0.4, 0x7a7468, s * (CAUSEWAY.half - 0.3), 0, z); if (Math.round(z) % 12 === 0) { this.box(0.14, 2.6, 0.14, 0x4a2a1e, s * (CAUSEWAY.half - 0.3), 1.3, z); this.add(new THREE.SphereGeometry(0.28, 8, 6), 0xff6a3a, s * (CAUSEWAY.half - 0.3), 3.9, z); } }
    // 海上祭台：方形石台、四角石柱、中央龍紋圓盤
    const P = PLATFORM;
    this.box(P.half * 2, 0.6, P.half * 2, 0xa8a294, P.x, -0.4, P.z);
    this.add(new THREE.CylinderGeometry(7, 7, 0.06, 40), 0x6a8aa8, P.x, 0.22, P.z); this.add(new THREE.RingGeometry(5.2, 6, 40).rotateX(-Math.PI / 2), 0xd8c070, P.x, 0.26, P.z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = P.x + sx * (P.half - 2), z = P.z + sz * (P.half - 2); this.box(1.6, 6, 1.6, 0x8a8478, x, 0, z); this.add(new THREE.ConeGeometry(1.2, 1.4, 4), 0x3a6a8a, x, 6.7, z, Math.PI / 4); this.collide(x, z, 1.6, 1.6); }
    // 龍宮海門：海中兩根珊瑚色巨柱＋雙層橫樑
    for (const s of [-1, 1]) this.box(2.4, 16, 2.4, 0xc0503a, s * 9, -2, SEA_GATE_Z);
    this.box(24, 1.6, 2.6, 0x2e4a6a, 0, 13, SEA_GATE_Z); this.box(20, 1.2, 2.2, 0xc0503a, 0, 10.5, SEA_GATE_Z); this.add(new THREE.ConeGeometry(1.4, 2.4, 6), 0xe8d070, 0, 15.8, SEA_GATE_Z);
    // 海中礁岩
    for (let i = 0; i < 16; i++) { const x = (rnd() < 0.5 ? -1 : 1) * (26 + rnd() * 40), z = SHORE_Z - 12 - rnd() * 110, r = 1.5 + rnd() * 3; this.add(new THREE.DodecahedronGeometry(r, 0), 0x6a6a64, x, r * 0.2, z, rnd() * 3, rnd(), 0); }
  }
  boat(x, z, ry, beached) {
    this.add(new THREE.CylinderGeometry(1.1, 0.7, 5.5, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI), 0x7a5232, x, beached ? 0.5 : 0.3, z, ry);
    if (!beached) { this.box(0.16, 4, 0.16, 0x5a3a22, x, 0.3, z, ry); this.add(new THREE.PlaneGeometry(2.4, 2.6), 0xe6dcc0, x + 0.1, 2.8, z, ry + Math.PI / 2); }
    else this.collide(x, z, 2.4, 2.4, 0);
  }
  buildSea() {
    const g = new THREE.PlaneGeometry(320, 200, 64, 40); g.rotateX(-Math.PI / 2); this.seaGeo = g; this.seaBase = g.attributes.position.array.slice();
    this.sea = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x2f7aa8, transparent: true, opacity: 0.9 })); this.sea.position.set(0, -0.15, SHORE_Z - 98); this.root.add(this.sea);
    // 岸邊浪花
    this.foam = new THREE.Mesh(new THREE.PlaneGeometry(320, 1.4), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.6, depthWrite: false })); this.foam.rotation.x = -Math.PI / 2; this.foam.position.set(0, 0.04, SHORE_Z + 0.4); this.root.add(this.foam);
  }
  // 海面：棧道與祭台之外都不能走
  seaCollision() {
    const H = CAUSEWAY.half, P = PLATFORM, big = 200;
    this.boxes.push({ minX: -big, maxX: -H, minZ: P.z + P.half, maxZ: SHORE_Z, sea: true }, { minX: H, maxX: big, minZ: P.z + P.half, maxZ: SHORE_Z, sea: true });
    this.boxes.push({ minX: -big, maxX: P.x - P.half, minZ: -big * 2, maxZ: P.z + P.half, sea: true }, { minX: P.x + P.half, maxX: big, minZ: -big * 2, maxZ: P.z + P.half, sea: true });
    this.boxes.push({ minX: -big, maxX: big, minZ: -big * 2, maxZ: P.z - P.half, sea: true });
    // 東西碼頭木棧可以走（從海面碰撞挖掉）：簡化為不挖，木棧只是景觀
  }
  resolve(p, r) {
    const B = BOUNDS2; p.x = Math.min(B.maxX - r, Math.max(B.minX + r, p.x)); p.z = Math.min(B.maxZ - r, Math.max(B.minZ + r, p.z));
    for (const b of this.boxes) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb); if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r; }
    }
    return p;
  }
  update(dt, t) {
    const a = this.seaGeo.attributes.position, base = this.seaBase;
    for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; a.array[i * 3 + 1] = Math.sin(x * 0.12 + t * 1.3) * 0.18 + Math.cos(z * 0.15 + t * 0.9) * 0.16; }
    a.needsUpdate = true; this.seaGeo.computeVertexNormals();
    this.foam.material.opacity = 0.45 + Math.sin(t * 1.6) * 0.2; this.foam.position.z = SHORE_Z + 0.4 + Math.sin(t * 0.8) * 0.5;
  }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
}
