// 從角色模型移除自帶的武器網格（換成新武器前用）。
// 用法：node tools/remove-part.mjs in.glb out.glb '<json>'
//   {"component":{"xMax":-0.45}}：移除整塊獨立網格（包圍盒 x 最大值小於 xMax 的連通塊）
//   {"cylinder":{"x":-0.52,"z":0.22,"seg":[[y0,y1,r],...]}}：移除直立圓柱範圍內的三角形（三個頂點都在範圍內才移除）
//   {"node":"長槍_右手"}：移除某個節點（不綁骨的武器）
// 座標＝網格原始座標（量化後的 -1～1 空間），用 tools/_comps.mjs、tools/_axis.mjs 查
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, compactPrimitive } from '@gltf-transform/functions';

const [, , src, dst, optS] = process.argv; const opt = JSON.parse(optS);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(src); const root = doc.getRoot();
if (opt.node) { for (const n of root.listNodes()) if (n.getName() === opt.node) { n.listChildren().forEach((c) => c.dispose()); n.dispose(); } }
let removed = 0;
for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
  if (!prim.getAttribute('JOINTS_0') || !(opt.component || opt.cylinder)) continue;
  const P = prim.getAttribute('POSITION'), I = prim.getIndices().getArray(), n = P.getCount(); const pos = []; for (let i = 0; i < n; i++) pos.push(P.getElement(i, []));
  let drop;
  if (opt.component) {
    const par = Int32Array.from({ length: n }, (_, i) => i); const f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; const u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
    for (let t = 0; t < I.length; t += 3) { u(I[t], I[t + 1]); u(I[t + 1], I[t + 2]); }
    const key = new Map(); pos.forEach((q, i) => { const k = q.map((v) => Math.round(v * 1e4)).join(','); if (key.has(k)) u(i, key.get(k)); else key.set(k, i); });
    const xmax = new Map(); pos.forEach((q, i) => { const r = f(i); xmax.set(r, Math.max(xmax.get(r) ?? -9, q[0])); });
    drop = (i) => xmax.get(f(i)) < opt.component.xMax;
  } else {
    const C = opt.cylinder; drop = (i) => { const q = pos[i]; const s = C.seg.find(([a, b]) => q[1] >= a && q[1] <= b); return !!s && Math.hypot(q[0] - C.x, q[2] - C.z) < s[2]; };
  }
  const keep = []; for (let t = 0; t < I.length; t += 3) { if (drop(I[t]) && drop(I[t + 1]) && drop(I[t + 2])) { removed++; continue; } keep.push(I[t], I[t + 1], I[t + 2]); }
  prim.getIndices().setArray(new Uint32Array(keep)); compactPrimitive(prim);
}
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
await io.write(dst, doc); console.log(JSON.stringify({ removedTris: removed }));
