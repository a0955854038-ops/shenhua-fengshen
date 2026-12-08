// 植被與岩石（程序化模型，正式 Poly Haven 模型放入後會自動改用）：
//  • 松樹：彎曲樹幹＋分層枝條＋針葉簇（透明貼圖卡片），近／遠兩級 LOD
//  • 竹子：竹節＋竹葉卡片
//  • 岩石：雜訊變形，PBR 岩石貼圖
//  • 草叢、野花：隨風擺動
//  InstancedLOD：每 0.25 秒依鏡頭距離分配實例到各級 LOD，並做視野剔除（不在畫面內的不畫）
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cylGeo } from './Geo.js';
import { pbr } from '../../render/Materials.js';
import { grassTexture, tuftGeometry } from '../Terrain.js';

const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---- 風：所有植物共用的時間 uniform ----
export const WIND = { uTime: { value: 0 }, uStrength: { value: 1 } };
function windify(m, { heightK = 0.12, key }) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = WIND.uTime; sh.uniforms.uWind = WIND.uStrength;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip = vec3(0.0);
        #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz;
        #endif
        float h = max(position.y, 0.0); float k = h * h * ${heightK.toFixed(3)} * uWind;
        transformed.x += sin(uTime * 1.3 + ip.x * 0.21 + ip.z * 0.13 + position.y * 0.6) * k;
        transformed.z += cos(uTime * 1.1 + ip.z * 0.19 + position.x * 0.4) * k * 0.7; }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

// ---- 針葉／竹葉貼圖（透明）----
let _needle = null, _bambooLeaf = null;
function needleTexture() {
  if (_needle) return _needle;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rngOf(91);
  // 松針簇：數條小枝，每條小枝兩側密生針葉；外輪廓不規則（避免看起來像方塊）
  x.lineCap = 'round';
  for (let b = 0; b < 9; b++) {
    const ang = -Math.PI / 2 + (b - 4) * 0.28 + (r() - 0.5) * 0.15, L = S * (0.32 + r() * 0.16), ox = S / 2, oy = S * 0.92;
    const ex = ox + Math.cos(ang) * L * 1.1, ey = oy + Math.sin(ang) * L * 1.6;
    x.strokeStyle = '#3a2a1c'; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ex, ey); x.stroke();
    for (let i = 0; i < 70; i++) {
      const t = 0.25 + r() * 0.75, px = ox + (ex - ox) * t, py = oy + (ey - oy) * t, side = r() < 0.5 ? -1 : 1, nl = 14 + r() * 26 * (1.1 - t * 0.5), na = ang + side * (0.7 + r() * 0.6);
      const g = 60 + Math.floor(r() * 75); x.strokeStyle = `rgb(${Math.floor(g * 0.55)},${g},${Math.floor(g * 0.42)})`; x.lineWidth = 2 + r() * 1.5;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (_needle = t);
}
function bambooLeafTexture() {
  if (_bambooLeaf) return _bambooLeaf;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rngOf(17);
  for (let i = 0; i < 46; i++) {
    const cx = 30 + r() * 196, cy = 20 + r() * 216, a = r() * Math.PI * 2, L = 40 + r() * 40, W = 6 + r() * 5, g = 90 + Math.floor(r() * 80);
    x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = `rgb(${g * 0.6},${g},${g * 0.4})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.5, -W, L, 0); x.quadraticCurveTo(L * 0.5, W, 0, 0); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_bambooLeaf = t);
}

// ---- 卡片：以 (x,y,z) 為中心、朝 dir 方向的交叉面片 ----
function cardCluster(parts, cx, cy, cz, size, rot, tilt) {
  for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(size, size * 0.8); g.rotateX(tilt); g.rotateY(rot + k * Math.PI / 2); g.translate(cx, cy, cz);
    // 法線朝上偏外：光照比較像樹冠
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new THREE.Vector3(cx * 0.6, 1.2, cz * 0.6).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    parts.push(g);
  }
}

// 松樹幾何（near：細節；far：簡化）
export function pineGeometry(seed, lod = 'near') {
  const r = rngOf(seed), trunkParts = [], leafParts = [];
  const H = 7 + r() * 3, lean = (r() - 0.5) * 0.5, seg = lod === 'near' ? 6 : 3;
  // 樹幹：數段漸細、略彎
  let px = 0, pz = 0;
  for (let i = 0; i < seg; i++) {
    const y0 = (i / seg) * H, y1 = ((i + 1) / seg) * H, r0 = 0.32 * (1 - i / seg * 0.8), r1 = 0.32 * (1 - (i + 1) / seg * 0.8);
    const nx = px + lean * (1 / seg) * (i + 1) * 0.6, nz = pz + Math.sin(i + seed) * 0.08;
    const g = cylGeo(r1, r0, y1 - y0, lod === 'near' ? 9 : 5, true); g.translate(0, (y0 + y1) / 2, 0);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) - y0) / (y1 - y0); p.setX(k, p.getX(k) + px + (nx - px) * t); p.setZ(k, p.getZ(k) + pz + (nz - pz) * t); }
    g.computeVertexNormals(); trunkParts.push(g); px = nx; pz = nz;
  }
  // 枝層：由下往上變短
  const tiers = lod === 'near' ? 6 : 4;
  for (let t = 0; t < tiers; t++) {
    const y = H * (0.38 + (t / tiers) * 0.58), reach = (1 - t / tiers) * 2.6 + 0.6, nb = lod === 'near' ? 5 : 4, off = r() * 6.28;
    for (let b = 0; b < nb; b++) {
      const a = off + (b / nb) * Math.PI * 2 + (r() - 0.5) * 0.5, L = reach * (0.75 + r() * 0.4), ex = px * (y / H) + Math.cos(a) * L, ez = Math.sin(a) * L, ey = y + L * 0.12 - L * L * 0.05;
      if (lod === 'near') { const br = cylGeo(0.025, 0.07, L, 5, true); br.translate(0, L / 2, 0); br.rotateZ(-Math.PI / 2 + 0.25); br.rotateY(-a); br.translate(px * (y / H), y, 0); trunkParts.push(br); }
      const n = lod === 'near' ? 4 : 2;
      for (let k = 0; k < n; k++) { const f = (k + 1) / n; cardCluster(leafParts, px * (y / H) + (ex - px * (y / H)) * f, y + (ey - y) * f + 0.15, ez * f, (lod === 'near' ? 1.5 : 2.1) * (1.1 - t / tiers * 0.35), a + r(), -0.45 + r() * 0.3); }
    }
  }
  cardCluster(leafParts, px, H + 0.3, pz, lod === 'near' ? 1.4 : 2.2, r() * 6, -0.1);
  return { trunk: mergeGeometries(trunkParts.map((g) => g.index ? g.toNonIndexed() : g)), leaves: mergeGeometries(leafParts.map((g) => g.toNonIndexed())) };
}
export function bambooGeometry(seed, lod = 'near') {
  const r = rngOf(seed), stalks = [], leaves = [], H = 6.5 + r() * 1.5, nodes = lod === 'near' ? 9 : 4;
  for (let i = 0; i < nodes; i++) { const y0 = (i / nodes) * H, h = H / nodes; const g = cylGeo(0.075, 0.085, h - 0.04, lod === 'near' ? 7 : 4, true); g.translate(0, y0 + h / 2, 0); stalks.push(g); if (lod === 'near') { const ring = cylGeo(0.095, 0.095, 0.05, 7, true); ring.translate(0, y0 + h, 0); stalks.push(ring); } }
  for (let i = 0; i < (lod === 'near' ? 7 : 3); i++) { const y = H * (0.55 + i * 0.065), a = r() * 6.28; cardCluster(leaves, Math.cos(a) * 0.5, y, Math.sin(a) * 0.5, 1.4 + r() * 0.6, a, -0.6 + r() * 0.4); }
  return { trunk: mergeGeometries(stalks.map((g) => g.toNonIndexed())), leaves: mergeGeometries(leaves.map((g) => g.toNonIndexed())) };
}
// 岩石：雜訊變形二十面體，盒狀投影 UV
export function rockGeometry(seed, detail = 2) {
  const r = rngOf(seed), g = new THREE.IcosahedronGeometry(1, detail).toNonIndexed(), p = g.attributes.position;
  const f1 = 1.5 + r() * 2, f2 = 4 + r() * 3, o = r() * 10;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + Math.sin(x * f1 + o) * Math.cos(z * f1 - o) * 0.18 + Math.sin(y * f2 + x * 3 + o) * 0.06; p.setXYZ(i, x * n * 1.15, y * n * (0.55 + r() * 0.02), z * n); }
  g.computeVertexNormals();
  const uv = new Float32Array(p.count * 2), n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); for (let k = 0; k < 3; k++) { const j = i + k; const [a, b] = ay > ax && ay > az ? [p.getX(j), p.getZ(j)] : ax > az ? [p.getZ(j), p.getY(j)] : [p.getX(j), p.getY(j)]; uv[j * 2] = a * 1.6; uv[j * 2 + 1] = b * 1.6; } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// ---- 材質 ----
let _mats = null;
export function natureMats() {
  if (_mats) return _mats;
  const leaf = windify(new THREE.MeshStandardMaterial({ map: needleTexture(), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.85, color: 0xb8c8a0 }), { heightK: 0.0045, key: 'leaf-wind' });
  const bamLeaf = windify(new THREE.MeshStandardMaterial({ map: bambooLeafTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75, color: 0xc8d8a8 }), { heightK: 0.006, key: 'bleaf-wind' });
  const bark = pbr('bark'), bamboo = windify(pbr('bamboo').clone(), { heightK: 0.003, key: 'bamboo-wind' });
  const tuft = windify(new THREE.MeshStandardMaterial({ map: grassTexture(), alphaTest: 0.5, roughness: 0.95, color: 0x7f9a50 }), { heightK: 0.45, key: 'tuft-wind' });
  return (_mats = { leaf, bamLeaf, bark, bamboo, rock: pbr('rock'), tuft, flower: new THREE.MeshStandardMaterial({ roughness: 0.6, emissive: 0x111111 }) });
}

// ---- 實例化＋LOD＋視野剔除 ----
const _f = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), _M = new THREE.Matrix4();
export class InstancedLOD {
  // levels: [{ parts: [[geo, mat], …], dist }]（dist＝此級最遠距離）；items: [{ matrix, x, z, r }]
  constructor(root, levels, items, { shadow = true } = {}) {
    this.levels = levels.map((L) => ({ dist: L.dist, meshes: L.parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, items.length); im.count = 0; im.frustumCulled = false; im.castShadow = shadow && L.shadow !== false; im.receiveShadow = true; im.userData.static = true; root.add(im); return im; }) }));
    this.items = items; this.t = 0;
  }
  update(dt, camera, force) {
    if (!force && (this.t -= dt) > 0) return; this.t = 0.25;
    const cp = camera.position, cr = camera.rotation; if (!force && this._lp && Math.abs(cp.x - this._lp[0]) + Math.abs(cp.z - this._lp[1]) < 1.5 && Math.abs(cr.y - this._lp[2]) < 0.05 && Math.abs(cr.x - this._lp[3]) < 0.05) return;
    this._lp = [cp.x, cp.z, cr.y, cr.x];
    _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _f.setFromProjectionMatrix(_pm);
    const cx = camera.position.x, cz = camera.position.z, counts = this.levels.map(() => 0);
    for (const it of this.items) {
      _sp.center.set(it.x, it.h * 0.5, it.z); _sp.radius = it.r; const d = Math.hypot(it.x - cx, it.z - cz);
      // 陰影可能來自畫面外：近距離一律保留
      if (d > 14 && !_f.intersectsSphere(_sp)) continue;
      const li = this.levels.findIndex((L) => d <= L.dist); if (li < 0) continue;
      const L = this.levels[li]; for (const im of L.meshes) im.setMatrixAt(counts[li], it.matrix); counts[li]++;
    }
    this.levels.forEach((L, i) => L.meshes.forEach((im) => { im.count = counts[i]; im.instanceMatrix.needsUpdate = true; }));
  }
  dispose() { for (const L of this.levels) for (const im of L.meshes) { im.parent && im.parent.remove(im); im.geometry.dispose(); } }
}
export { tuftGeometry };
