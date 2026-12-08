// 幾何工具：所有 UV 以公尺為單位（配合 Materials.pbr 的 uvK）；依材質分桶合併，整個場景每種材質一個 draw call
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pbr } from '../../render/Materials.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

// 方塊：每一面的 UV 依實際尺寸換成公尺
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  return g;
}
// 圓柱：UV x 沿圓周（公尺）、y 沿高度
export function cylGeo(rt, rb, h, seg = 16, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), uv = g.attributes.uv, C = Math.PI * 2 * Math.max(rt, rb);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * C, uv.getY(i) * h);
  return g;
}
// 車削幾何（陶缸、柱礎、香爐）：profile＝[[半徑, 高度], …]
export function latheGeo(profile, seg = 20) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y)); const g = new THREE.LatheGeometry(pts, seg), uv = g.attributes.uv;
  let len = 0; for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
  const C = Math.PI * 2 * Math.max(...profile.map((p) => p[0]));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * C, uv.getY(i) * len);
  return g;
}
export function planeGeo(w, d) { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); return g; }

// 特殊材質名稱：'glow'（燈籠暖光）、'waterSurface'、'材質#色碼'（同貼圖換顏色）
const special = {};
export function resolveMat(name) {
  if (special[name]) return special[name];
  if (name === 'glow') return (special[name] = new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissive: 0xffb15a, emissiveIntensity: 2.4, roughness: 0.8 }));
  if (name === 'lotusLeaf') return (special[name] = new THREE.MeshStandardMaterial({ color: 0x3f7a3a, roughness: 0.45, side: THREE.DoubleSide }));
  if (name === 'lotusFlower') return (special[name] = new THREE.MeshStandardMaterial({ color: 0xf2a6c4, roughness: 0.6, emissive: 0x2a0a14 }));
  if (name === 'waterSurface') return (special[name] = new THREE.MeshStandardMaterial({ color: 0x24353a, roughness: 0.08, metalness: 0.1 }));
  const [base, col] = name.split('#'); return col ? pbr(base, { color: new THREE.Color('#' + col) }) : pbr(base);
}

// 依材質分桶收集幾何，最後合併
export class Builder {
  constructor() { this.buckets = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _v.set(x, y, z); _s.set(sx, sy, sz); _m.compose(_v, _q, _s); g.applyMatrix4(_m);
    if (!this.buckets.has(mat)) this.buckets.set(mat, []); this.buckets.get(mat).push(g); return g;
  }
  // 方塊：底部對齊 y
  box(mat, w, h, d, x, y, z, ry = 0) { return this.add(mat, boxGeo(w, h, d), x, y + h / 2, z, ry); }
  cyl(mat, rt, rb, h, x, y, z, seg = 16) { return this.add(mat, cylGeo(rt, rb, h, seg), x, y + h / 2, z); }
  // 套用一個整體變換（建築局部座標 → 世界座標）
  group(fn, x, z, ry) { const sub = new Builder(); fn(sub); for (const [mat, list] of sub.buckets) for (const g of list) this.add(mat, g, x, 0, z, ry); return this; }
  build(root, { cast = true, receive = true } = {}) {
    const out = [];
    for (const [name, list] of this.buckets) {
      if (!list.length) continue; const geo = mergeGeometries(list, false); geo.computeBoundingSphere();
      const mat = typeof name === 'string' ? resolveMat(name) : name;
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = cast && !mat.transparent; mesh.receiveShadow = receive; mesh.userData.static = true; mesh.name = 'hd:' + (mat.name || name);
      root.add(mesh); out.push(mesh);
    }
    this.buckets.clear(); return out;
  }
}
