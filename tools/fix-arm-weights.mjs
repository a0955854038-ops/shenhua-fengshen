// 修正「披風／衣襬被手臂骨拉走」：離手臂很遠的頂點，把手臂骨的權重改給胸口骨。
// 用法：node tools/fix-arm-weights.mjs in.glb out.glb '{"arms":["Bone_052","Bone_051","Bone_050","Bone_049"],"to":"Bone_033","dist":0.12}'
// arms 依序：上臂、前臂…手；dist：離手臂骨段（含手）超過幾公尺就算「不是手臂」（單位＝綁骨空間）
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

export async function fixWeights(inPath, outPath, opt) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(inPath); const root = doc.getRoot();
  const skin = root.listSkins()[0]; const J = skin.listJoints(); const ibm = skin.getInverseBindMatrices();
  const jp = J.map((j, i) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert()));
  const idx = (n) => J.findIndex((j) => j.getName() === n);
  // strip：整根骨頭的權重拿掉（綁錯的骨頭），高於 ySplit 的頂點給 toHigh、低於的給 toLow
  let stripped = 0;
  if (opt.strip) { const S = new Set(opt.strip.bones.map(idx)), hi = idx(opt.strip.toHigh), lo = idx(opt.strip.toLow); if ([...S, hi, lo].some((i) => i < 0)) throw new Error('strip bone not found');
    for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) { const P = prim.getAttribute('POSITION'), JO = prim.getAttribute('JOINTS_0'), WE = prim.getAttribute('WEIGHTS_0'); if (!JO) continue; const p = [], j = [], w = [];
      for (let k = 0; k < P.getCount(); k++) { JO.getElement(k, j); WE.getElement(k, w); if (!j.some((b, c) => S.has(b) && w[c] > 0)) continue; P.getElement(k, p); const to = p[1] >= opt.strip.ySplit ? hi : lo;
        let slot = j.findIndex((b, c) => b === to && w[c] > 0); let add = 0; for (let c = 0; c < 4; c++) if (S.has(j[c]) && w[c] > 0) { add += w[c]; if (slot < 0) { slot = c; j[c] = to; w[c] = 0; } else { w[c] = 0; j[c] = 0; } }
        w[slot] += add; JO.setElement(k, j); WE.setElement(k, w); stripped++; } } }
  const groups = opt.groups || (opt.arms ? [{ arms: opt.arms, to: opt.to }] : []);
  let moved = 0, total = 0;
  for (const g of groups) {
    const armIds = g.arms.map(idx), to = idx(g.to); if (armIds.some((i) => i < 0) || to < 0) throw new Error('bone not found ' + JSON.stringify(g));
    // 手臂骨段：各骨頭位置依序連起來，最後一根（手）往外延伸一段當作手掌＋兵器握把
    const pts = armIds.map((i) => jp[i]); const segs = []; for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i], pts[i + 1]]);
    const armSet = new Set(armIds); const seg = new THREE.Line3(), cp = new THREE.Vector3();
    const distTo = (p) => Math.min(...segs.map(([a, b]) => { seg.set(a, b); seg.closestPointToPoint(p, true, cp); return cp.distanceTo(p); }));
    for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION'), JO = prim.getAttribute('JOINTS_0'), WE = prim.getAttribute('WEIGHTS_0'); if (!P || !JO || !WE) continue;
      const p = [], j = [], w = []; const v = new THREE.Vector3();
      for (let k = 0; k < P.getCount(); k++) {
        P.getElement(k, p); JO.getElement(k, j); WE.getElement(k, w);
        let armW = 0; for (let c = 0; c < 4; c++) if (armSet.has(j[c])) armW += w[c]; if (armW <= 0) continue; total++;
        v.set(p[0], p[1], p[2]); const d = distTo(v); if (d < opt.dist) continue;
        // 遠離手臂：手臂權重全部轉給胸口骨（已有胸口骨的槽就加上去，沒有就佔用第一個手臂槽）
        let slot = j.indexOf(to); for (let c = 0; c < 4; c++) if (armSet.has(j[c])) { if (slot < 0) { slot = c; j[c] = to; } else if (c !== slot) { w[c] = 0; j[c] = 0; } }
        let sum = 0; for (let c = 0; c < 4; c++) if (c !== slot) sum += w[c]; w[slot] = Math.max(0, 1 - sum);
        JO.setElement(k, j); WE.setElement(k, w); moved++;
      }
    }
  }
  await io.write(outPath, doc); return { moved, total, stripped };
}
if (process.argv[1].endsWith('fix-arm-weights.mjs')) console.log(JSON.stringify(await fixWeights(process.argv[2], process.argv[3], JSON.parse(process.argv[4]))));
