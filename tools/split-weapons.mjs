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
  '1,1': { id: 'wpn_leizhenzi', name: '雷震子・雷神棍', len: 1.9, grip: 0.42, shaftW: 0.1 }, // 棍身粗、纏雲紋：柄的寬度上限放寬
  '1,2': { id: 'wpn_huangtianhua', name: '黃天化・玉金錘', len: 1.35, grip: 0.3, axisEnds: true }, // 錘：柄粗又不規則，改用「尾端吊環中心 → 錘頭頂端中心」當柄的軸線（兩者都左右對稱）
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
  // 柄的中心線（RANSAC）：沿主軸切片，每片把頂點分群，只留「細」的群當候選（柄是細圓柱；流蘇、飄帶是寬的片），
  // 再找最多片都對得上的一條直線＝柄。橫向座標 s（主軸的垂直方向）、深度 z，各自是 f（沿主軸比例）的一次函數
  const side = new THREE.Vector3(-d.y, d.x, 0), L = hi - lo, cand = [];
  const f0 = W.fan ? Math.max(0.05, W.grip - 0.12) : 0.03, f1 = W.fan ? W.grip + 0.04 : Math.min(0.9, W.grip + 0.32);
  for (let f = f0; f <= f1 + 1e-6; f += 0.015) {
    const s0 = lo + L * f, sl = pts.filter((p) => Math.abs(p.dot(d) - s0) < L * 0.006).map((p) => [p.dot(side), p.z]); if (sl.length < 4) continue;
    const gap = L * 0.008, par = sl.map((_, i) => i), fd = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < sl.length; i++) for (let j = i + 1; j < sl.length; j++) if (Math.hypot(sl[i][0] - sl[j][0], sl[i][1] - sl[j][1]) < gap) par[fd(i)] = fd(j);
    const G = new Map(); sl.forEach((q, i) => { const r = fd(i); if (!G.has(r)) G.set(r, []); G.get(r).push(q); });
    for (const g of G.values()) { if (g.length < 3) continue; const xs = g.map((q) => q[0]), zs = g.map((q) => q[1]); const w = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); if (w > L * (W.shaftW || 0.05)) continue;
      cand.push({ f, s: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 }); }
  }
  let bestLine = null; const tol = L * 0.006; let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let it = 0; it < 4000 && cand.length > 1; it++) {
    const A = cand[Math.floor(rnd() * cand.length)], B = cand[Math.floor(rnd() * cand.length)]; if (Math.abs(A.f - B.f) < 0.1) continue;
    const ks = (B.s - A.s) / (B.f - A.f), kz = (B.z - A.z) / (B.f - A.f); if (Math.abs(ks) * L > L * 0.5 && !W.fan) continue;
    const inl = cand.filter((c) => Math.hypot(c.s - (A.s + ks * (c.f - A.f)), c.z - (A.z + kz * (c.f - A.f))) < tol); const nf = new Set(inl.map((c) => c.f.toFixed(3))).size;
    if (!bestLine || nf > bestLine.nf) bestLine = { nf, inl };
  }
  const inl = bestLine ? bestLine.inl : cand; const lsq = (key) => { const n = inl.length, mf = inl.reduce((t, c) => t + c.f, 0) / n, mv = inl.reduce((t, c) => t + c[key], 0) / n; let sxy = 0, sxx = 0; for (const c of inl) { sxy += (c.f - mf) * (c[key] - mv); sxx += (c.f - mf) ** 2; } const k = sxx ? sxy / sxx : 0; return (f) => mv + k * (f - mf); };
  const fs = lsq('s'), fz = lsq('z');
  console.log(W.id, 'candidates', cand.length, 'shaft slices', bestLine && bestLine.nf);
  const pA = d.clone().multiplyScalar(lo + L * f0).add(side.clone().multiplyScalar(fs(f0))), pB = d.clone().multiplyScalar(lo + L * f1).add(side.clone().multiplyScalar(fs(f1)));
  if (W.axisEnds) { // 兩端中心連線：尾端 3%、頂端 10% 的頂點中心（兩端都對稱，在軸線上）；用 0～1 之間的初步主軸切
    const cOf = (q) => { const v = new THREE.Vector3(); q.forEach((p) => v.add(p)); return v.divideScalar(q.length); };
    const A = cOf(pts.filter((p) => p.dot(d) < lo + L * 0.03)), B = cOf(pts.filter((p) => p.dot(d) > hi - L * 0.1));
    const nd = B.clone().sub(A); const gp = A.clone().addScaledVector(nd, W.grip); nd.z = 0; nd.normalize(); d = nd;
    let l2 = 1e9, h2 = -1e9; for (const p of pts) { const t = p.dot(d); l2 = Math.min(l2, t); h2 = Math.max(h2, t); }
    const gp2 = A.clone().addScaledVector(d, (l2 + (h2 - l2) * W.grip) - A.dot(d)); gp2.z = gp.z;
    var gripOverride = gp2;
  }
  // 握把＝柄中心線上 grip 比例的位置（用修正前的主軸座標算）
  const gS = lo + L * W.grip, grip = (typeof gripOverride !== 'undefined' && gripOverride) || d.clone().multiplyScalar(gS).add(side.clone().multiplyScalar(fs(W.grip))); if (!(typeof gripOverride !== 'undefined' && gripOverride)) grip.z = fz(W.grip);
  if (!W.fan && !W.axisEnds) { const nd = pB.clone().sub(pA); nd.z = 0; nd.normalize(); if (nd.angleTo(d) < (W.maxTilt || 0.2)) d = nd; } // 只修平面內的方向（深度另外對齊）
  { let l2 = 1e9, h2 = -1e9; for (const p of pts) { const t = p.dot(d); l2 = Math.min(l2, t); h2 = Math.max(h2, t); } lo = l2; hi = h2; }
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
