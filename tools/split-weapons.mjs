// 把使用者的六把武器（同一個網格、排成 2×3）拆成六個武器模型，並擺正：
// 握把在原點、武器尖端朝 +Y、刃面朝 ±Z（手骨上的握法由遊戲端決定），長度換成公尺。
// 用法：node tools/split-weapons.mjs 武器.glb public/models
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, compactPrimitive, textureCompress, dedup, quantize } from '@gltf-transform/functions';
import sharp from 'sharp';
import * as THREE from 'three';

// 格子（列, 行）→ 武器設定。len：全長（公尺）；grip：握把位置（從尾端算起的比例）；flat：平面武器（扇）以寬邊當 X
export const WEAPONS = {
  '0,0': { id: 'wpn_yangjian', name: '楊戩・三尖兩刃刀', len: 2.4, grip: 0.36 },
  '0,1': { id: 'wpn_nezha', name: '哪吒・火尖槍', len: 2.3, grip: 0.36 },
  '0,2': { id: 'wpn_daji', name: '妲己・九尾狐靈扇', len: 0.62, grip: 0.36, fan: true },
  '1,0': { id: 'wpn_aobing', name: '敖丙・冰龍戟', len: 2.3, grip: 0.36 },
  '1,1': { id: 'wpn_leizhenzi', name: '雷震子・雷神棍', len: 1.9, grip: 0.42 },
  '1,2': { id: 'wpn_huangtianhua', name: '黃天化・玉金錘', len: 1.35, grip: 0.2 },
};

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'sharp': sharp });
const [, , src, outDir] = process.argv;
const base = await io.read(src);
const prim0 = base.getRoot().listMeshes()[0].listPrimitives()[0];
const P = prim0.getAttribute('POSITION'), I = prim0.getIndices(); const nV = P.getCount(), idx = I.getArray();
const pos = []; for (let i = 0; i < nV; i++) pos.push(P.getElement(i, []));
// 連通分量（同位置的頂點也算相連：UV 接縫會把頂點拆開）
const par = Int32Array.from({ length: nV }, (_, i) => i); const find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; const uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
for (let t = 0; t < idx.length; t += 3) { uni(idx[t], idx[t + 1]); uni(idx[t + 1], idx[t + 2]); }
const key = new Map(); pos.forEach((p, i) => { const k = p.map((v) => Math.round(v * 1e4)).join(','); if (key.has(k)) uni(i, key.get(k)); else key.set(k, i); });
const comp = new Map(); for (let i = 0; i < nV; i++) { const r = find(i); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(i); }
const cellOf = (v) => { const c = new THREE.Vector3(); v.forEach((i) => c.add(new THREE.Vector3(...pos[i]))); c.divideScalar(v.length); return `${c.y > 0 ? 0 : 1},${c.x < -0.32 ? 0 : c.x < 0.32 ? 1 : 2}`; };
const vCell = new Array(nV); for (const v of comp.values()) { const c = cellOf(v); v.forEach((i) => { vCell[i] = c; }); }
console.log('components', comp.size);

for (const [cell, W] of Object.entries(WEAPONS)) {
  const doc = await io.read(src); const root = doc.getRoot(); const prim = root.listMeshes()[0].listPrimitives()[0];
  const keep = []; for (let t = 0; t < idx.length; t += 3) if (vCell[idx[t]] === cell) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  prim.getIndices().setArray(new Uint32Array(keep)); compactPrimitive(prim);
  const PP = prim.getAttribute('POSITION'), n = PP.getCount(); const pts = []; for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(...PP.getElement(i, [])));
  // 主軸：在 XY 平面上找最長的方向（武器都是斜放的平面圖）
  let best = null; for (let a = 0; a < 180; a += 0.5) { const d = new THREE.Vector3(Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180), 0); let lo = 1e9, hi = -1e9; for (const p of pts) { const s = p.dot(d); lo = Math.min(lo, s); hi = Math.max(hi, s); } if (!best || hi - lo > best.L) best = { d, L: hi - lo, lo, hi }; }
  let d = best.d; if (d.y < 0) d.negate(); // 武器頭都在上方（圖中右上）
  if (W.fan) d = new THREE.Vector3(0, 1, 0); // 扇子：直立，扇骨匯集點在下
  let lo = 1e9, hi = -1e9; for (const p of pts) { const s = p.dot(d); lo = Math.min(lo, s); hi = Math.max(hi, s); }
  // 橫向中心（主軸的垂直方向）：用靠近握把那一段的中心，柄才會剛好在原點
  const side = new THREE.Vector3(-d.y, d.x, 0); const gS = lo + (hi - lo) * W.grip; const near = pts.filter((p) => Math.abs(p.dot(d) - gS) < (hi - lo) * 0.04);
  const sc = near.length ? near.reduce((a, p) => a + p.dot(side), 0) / near.length : 0; const zc = near.length ? near.reduce((a, p) => a + p.z, 0) / near.length : 0;
  const grip = d.clone().multiplyScalar(gS).add(side.clone().multiplyScalar(sc)); grip.z = zc;
  const k = W.len / (hi - lo);
  // 旋轉：主軸 d → +Y，原本的 +Z（面向鏡頭）→ +Z
  const rot = new THREE.Matrix4().makeBasis(new THREE.Vector3(d.y, -d.x, 0), d, new THREE.Vector3(0, 0, 1)).transpose();
  const M = new THREE.Matrix4().makeScale(k, k, k).multiply(rot).multiply(new THREE.Matrix4().makeTranslation(-grip.x, -grip.y, -grip.z));
  const node = root.listNodes().find((x) => x.getMesh()); node.setMatrix(M.toArray());
  const { flatten, clearNodeTransform } = await import('@gltf-transform/functions'); clearNodeTransform(node);
  node.setName(W.id); root.listMeshes()[0].setName(W.id);
  await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024] }), quantize());
  await io.write(`${outDir}/${W.id}.glb`, doc);
  const b = new THREE.Box3().setFromPoints(pts.map((p) => p.clone().applyMatrix4(M)));
  console.log(W.id, 'tris', keep.length / 3, 'size', b.getSize(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)).join('x'), 'min', b.min.toArray().map((v) => v.toFixed(2)).join(','));
}
