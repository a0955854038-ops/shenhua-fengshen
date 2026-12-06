// 程序化地圖共用底層（第四關起）：頂點色合併幾何、方塊碰撞、邊界、dispose。
// 子類別在 build() 用 add／box／roof／collide 蓋場景，最後呼叫 finish() 合併成一個網格。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _c = new THREE.Color();
export function colored(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (g.attributes.uv) g.deleteAttribute('uv');
  _c.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = _c.r; a[i * 3 + 1] = _c.g; a[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export class WorldBase {
  constructor(scene, { id, spawn, bounds }) {
    this.scene = scene; this.id = id; this.spawn = spawn; this.bounds = bounds; this.parts = []; this.boxes = []; this.anims = [];
    this.root = new THREE.Group(); scene.add(this.root);
  }
  finish() { this.mesh = new THREE.Mesh(mergeGeometries(this.parts, false), new THREE.MeshLambertMaterial({ vertexColors: true })); this.parts = null; this.root.add(this.mesh); }
  add(geo, color, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { const g = colored(geo, color); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s))); this.parts.push(g); }
  box(w, h, d, color, x, y, z, ry = 0, rz = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry, 0, rz); }
  collide(x, z, w, d, pad = 0.2) { this.boxes.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad }); }
  roof(w, d, h, color, x, y, z, ry = 0, rz = 0) { const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(w, h, d * 0.62); this.add(g, color, x, y + h * 0.5, z, ry, 0, rz); }
  // 中式飛簷屋頂：下層寬簷＋上層屋脊＋兩端翹角
  eaves(w, d, color, x, y, z, ridge = 0x2a1a12) {
    this.box(w + 1.6, 0.25, d + 1.6, color, x, y, z); this.roof(w + 1.2, d + 1.4, 1.6, color, x, y + 0.2, z);
    this.box(w + 0.6, 0.22, 0.3, ridge, x, y + 1.75, z);
    for (const s of [-1, 1]) this.add(new THREE.ConeGeometry(0.18, 0.9, 4), ridge, x + s * (w / 2 + 0.6), y + 2.0, z, 0, 0, -s * 0.5);
  }
  pointLight(color, intensity, dist, x, y, z) { const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.set(x, y, z); this.root.add(l); return l; }
  resolve(p, r) {
    const B = this.bounds; p.x = Math.min(B.maxX - r, Math.max(B.minX + r, p.x)); p.z = Math.min(B.maxZ - r, Math.max(B.minZ + r, p.z));
    for (const b of this.boxes) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ)), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb); if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r; }
    }
    return p;
  }
  update(dt, t) { for (const f of this.anims) f(dt, t); }
  dispose() { this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
}
