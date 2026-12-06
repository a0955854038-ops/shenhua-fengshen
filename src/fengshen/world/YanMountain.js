// 第三關地圖「燕山雷鳴」（程序化場景，雷雨夜）：
// 山腳荒村（破屋、倒塌籬笆）→ 松林古道（雷擊焦木）→ 雷鳴峽谷（兩側高岩壁）→ 石階 → 山頂雷壇（Boss 場地：八面雷鼓石柱、中央銅柱）
// 天氣：雨滴粒子跟著鏡頭、隨機閃電（天空閃白＋落雷光柱）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOUNDS3 = { minX: -60, maxX: 60, minZ: -186, maxZ: 62 };
export const SPAWN3 = new THREE.Vector3(0, 0, 54);
export const GORGE = { minZ: -118, maxZ: -56, half: 12 };
export const SUMMIT = { x: 0, z: -152, r: 22 };

const _c = new THREE.Color();
function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g.attributes.uv) g.deleteAttribute('uv');
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}

export class YanMountain {
  constructor(scene) {
    this.scene = scene; this.parts = []; this.boxes = []; this.id = 's3'; this.spawn = SPAWN3; this.bounds = BOUNDS3;
    this.root = new THREE.Group(); scene.add(this.root);
    this.sky = new THREE.Color(0x4a5466); scene.background = this.sky.clone(); scene.fog = new THREE.Fog(0x4a5466, 35, 150);
    this.hemi = new THREE.HemisphereLight(0xb8c4dc, 0x2a3024, 1.05); this.root.add(this.hemi);
    const moon = new THREE.DirectionalLight(0xc8d4f0, 0.9); moon.position.set(20, 50, 30); this.root.add(moon);
    this.build();
    this.mesh = new THREE.Mesh(mergeGeometries(this.parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })); this.parts = null; this.root.add(this.mesh);
    this.pines(); this.rain(); this.bolts = []; this.nextBolt = 2; this.flash = 0;
  }
  add(geo, color, x, y, z, ry = 0, rx = 0, rz = 0) { const g = colored(geo, color); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); this.parts.push(g); }
  box(w, h, d, color, x, y, z, ry = 0, rz = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry, 0, rz); }
  collide(x, z, w, d, pad = 0.2) { this.boxes.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad }); }
  roof(w, d, h, color, x, y, z, ry = 0, rz = 0) { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(w, h, d * 0.62); this.add(g, color, x, y + h * 0.5, z, ry, 0, rz); }
  ruin(x, z, w, d, broken) { // 破屋：缺角牆、塌陷屋頂
    this.box(w, broken ? 1.6 : 3, 0.4, 0x6a6458, x, 0, z - d / 2); this.box(0.4, 2.6, d, 0x6a6458, x - w / 2, 0, z); this.box(0.4, broken ? 1.2 : 2.8, d, 0x5e584e, x + w / 2, 0, z);
    this.box(w * 0.4, 2.4, 0.4, 0x6a6458, x - w * 0.3, 0, z + d / 2);
    if (broken) this.roof(w + 1, d + 1, 1.3, 0x2a2e34, x + 0.6, 0.6, z, 0.2, 0.35); else this.roof(w + 1.2, d + 1.4, 1.5, 0x2a2e34, x, 3, z);
    this.collide(x, z, w + 0.4, d + 0.4);
  }
  build() {
    const B = BOUNDS3;
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 90, B.maxZ - B.minZ + 90).rotateX(-Math.PI / 2), 0x3e4a36, 0, 0, (B.maxZ + B.minZ) / 2);
    // 遠山（群峰，越往北越高）
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = 110 + (i % 4) * 12; this.add(new THREE.ConeGeometry(24 + (i % 3) * 7, 40 + (i % 5) * 14, 5), i % 2 ? 0x2e3832 : 0x36423a, Math.cos(a) * r * 0.9, 16, -62 + Math.sin(a) * r * 1.15); }
    // 泥濘山路（全程）＋水窪
    this.add(new THREE.PlaneGeometry(6, 186).rotateX(-Math.PI / 2), 0x6a5a44, 0, 0.02, -36);
    for (const [x, z, r] of [[-2, 30, 1.4], [1.5, 6, 1.1], [-1, -30, 1.6], [2, -80, 1.2], [-1.5, -100, 1.0]]) this.add(new THREE.CircleGeometry(r, 16).rotateX(-Math.PI / 2), 0x58708a, x, 0.03, z);
    // 山腳荒村
    for (const [x, z, w, d, b] of [[-12, 40, 7, 5, false], [13, 34, 6, 5, true], [-14, 22, 6, 6, true], [12, 16, 7, 5, false], [-11, 4, 5, 5, true], [14, 0, 6, 5, true]]) this.ruin(x, z, w, d, b);
    for (let i = 0; i < 9; i++) { const z = 46 - i * 6, s = i % 2 ? 1 : -1; this.box(2.4, 0.9, 0.12, 0x5a4632, s * 5.5, 0, z, 0, i % 3 === 0 ? 0.4 : 0); } // 倒塌籬笆
    this.box(1.8, 1.6, 1.8, 0x6a6a60, 6, 0, 26); this.add(new THREE.CylinderGeometry(1, 1, 0.3, 12), 0x3a4a5a, 6, 1.7, 26); this.collide(6, 26, 1.8, 1.8); // 古井
    // 松林古道：雷擊焦木
    for (const [x, z] of [[-6, -22], [7, -34], [-8, -46], [5, -14]]) { this.add(new THREE.CylinderGeometry(0.25, 0.45, 5, 6), 0x1e1a16, x, 2.5, z, 0, 0, 0.15); this.add(new THREE.CylinderGeometry(0.12, 0.2, 2, 5), 0x1e1a16, x + 0.8, 4.2, z, 0, 0, -0.9); this.collide(x, z, 0.9, 0.9); }
    // 雷鳴峽谷：兩側高岩壁（鋸齒狀）
    for (const s of [-1, 1]) {
      for (let z = GORGE.maxZ; z > GORGE.minZ; z -= 5) { const h = 14 + ((z * 7) % 6 + 6) % 6 * 2, w = 6 + ((z * 3) % 3 + 3) % 3; this.add(new THREE.BoxGeometry(w, h, 6), s > 0 ? 0x4a4e52 : 0x52565a, s * (GORGE.half + w / 2 - 0.5), h / 2, z, 0.1 * s, 0, 0.05 * s); }
      this.boxes.push({ minX: s > 0 ? GORGE.half : -200, maxX: s > 0 ? 200 : -GORGE.half, minZ: GORGE.minZ, maxZ: GORGE.maxZ });
    }
    for (const [x, z, r] of [[-7, -66, 1.4], [6, -82, 1.8], [-6, -96, 1.3], [8, -108, 1.1]]) { this.add(new THREE.DodecahedronGeometry(r, 0), 0x5a5e62, x, r * 0.5, z); this.collide(x, z, r * 1.5, r * 1.5, 0); }
    // 石階（裝飾，平地）與山頂雷壇
    for (let k = 0; k < 8; k++) this.box(10 - k * 0.2, 0.12 + k * 0.03, 1.2, 0x8a8478, 0, 0, -119 - k * 1.2);
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 6 : -200, maxX: s > 0 ? 200 : -6, minZ: -128, maxZ: GORGE.minZ }); // 石階兩側懸崖
    const S = SUMMIT;
    this.add(new THREE.CylinderGeometry(S.r, S.r + 1, 0.5, 48), 0x7a7468, S.x, 0.25, S.z);
    this.add(new THREE.RingGeometry(6, 7, 48).rotateX(-Math.PI / 2), 0xc8a84a, S.x, 0.52, S.z); this.add(new THREE.RingGeometry(12, 12.6, 48).rotateX(-Math.PI / 2), 0x9a8a5a, S.x, 0.52, S.z);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, x = S.x + Math.cos(a) * (S.r - 2.5), z = S.z + Math.sin(a) * (S.r - 2.5); this.box(1.4, 4.5, 1.4, 0x6a6458, x, 0, z); this.add(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 16), 0xa03a2a, x, 5.0, z, 0, Math.PI / 2, 0); this.collide(x, z, 1.4, 1.4); } // 雷鼓石柱
    this.box(1.2, 9, 1.2, 0x8a6a3a, S.x, 0, S.z - 14); this.add(new THREE.ConeGeometry(0.9, 1.6, 6), 0xc8a84a, S.x, 9.8, S.z - 14); this.collide(S.x, S.z - 14, 1.2, 1.2); // 銅柱（引雷）
    // 山頂外圍懸崖（雷壇以外不能走）
    const z0 = -128; for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? S.r + 0.5 : -200, maxX: s > 0 ? 200 : -(S.r + 0.5), minZ: -400, maxZ: z0 });
    this.boxes.push({ minX: -200, maxX: 200, minZ: -400, maxZ: S.z - S.r });
  }
  pines() {
    let seed = 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const trunk = new THREE.CylinderGeometry(0.18, 0.3, 3, 6).translate(0, 1.5, 0), a1 = new THREE.ConeGeometry(1.8, 3.2, 7).translate(0, 3.8, 0), a2 = new THREE.ConeGeometry(1.3, 2.6, 7).translate(0, 5.4, 0);
    const N = 230, im = new THREE.InstancedMesh(mergeGeometries([colored(trunk, 0x3a2a1e), colored(a1, 0x24402e), colored(a2, 0x2c4a34)]), new THREE.MeshLambertMaterial({ vertexColors: true }), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0, tries = 0;
    while (n < N && tries++ < 6000) {
      const x = BOUNDS3.minX + rnd() * (BOUNDS3.maxX - BOUNDS3.minX), z = 60 - rnd() * 118; // 山腳到峽谷口
      if (Math.abs(x) < 7.5 || (z > -10 && Math.abs(x) < 20)) continue;
      const s = 0.8 + rnd() * 0.8; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(n++, m);
      if (Math.abs(x) < 26) this.boxes.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 });
    }
    im.count = n; this.root.add(im);
  }
  rain() {
    const N = 2200, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 70; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 70; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8d8f0, size: 0.12, transparent: true, opacity: 0.6, depthWrite: false })); this.rainPts.frustumCulled = false; this.root.add(this.rainPts);
  }
  strike(x, z) { // 落雷：鋸齒光柱
    const pts = []; let px = x, pz = z; for (let y = 40; y >= 0; y -= 4) { pts.push(new THREE.Vector3(px, y, pz)); px += (Math.random() - 0.5) * 3; pz += (Math.random() - 0.5) * 3; }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf8f4ff, transparent: true, opacity: 1 })); this.root.add(line); this.bolts.push({ line, t: 0 });
  }
  resolve(p, r) {
    const B = BOUNDS3; p.x = Math.min(B.maxX - r, Math.max(B.minX + r, p.x)); p.z = Math.min(B.maxZ - r, Math.max(B.minZ + r, p.z));
    for (const b of this.boxes) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb); if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r; }
    }
    return p;
  }
  update(dt, t) {
    // 雨跟著鏡頭
    const c = this.scene.userData.camPos; if (c) this.rainPts.position.set(c.x, 0, c.z);
    const a = this.rainPts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.array[i * 3 + 1] - dt * 26; if (y < 0) y += 30; a.array[i * 3 + 1] = y; } a.needsUpdate = true;
    // 閃電：天空閃白、遠處落雷
    this.nextBolt -= dt;
    if (this.nextBolt <= 0) { this.nextBolt = 3 + Math.random() * 5; this.flash = 1; const ang = Math.random() * Math.PI * 2; const cx = c ? c.x : 0, cz = c ? c.z : 0; this.strike(cx + Math.cos(ang) * (30 + Math.random() * 30), cz + Math.sin(ang) * (30 + Math.random() * 30)); }
    this.flash = Math.max(0, this.flash - dt * 4); const f = this.flash * (0.6 + Math.random() * 0.4);
    this.hemi.intensity = 1.05 + f * 1.6; this.scene.background.copy(this.sky).lerp(_c.set(0xdfe6ff), f * 0.7); if (this.scene.fog) this.scene.fog.color.copy(this.scene.background);
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t += dt; b.line.material.opacity = Math.max(0, 1 - b.t * 4); if (b.t > 0.3) { this.root.remove(b.line); b.line.geometry.dispose(); this.bolts.splice(i, 1); } }
  }
  // Boss 擊敗後：雨停、天色轉亮、不再打雷
  calm() { this.calmed = true; this.rainPts.visible = false; this.sky.set(0x8aa0b8); this.nextBolt = 1e9; this.scene.fog.near = 60; this.scene.fog.far = 200; }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
}
