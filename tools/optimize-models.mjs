// 角色模型最佳化（原始檔約 10～50MB，手機載不動）：貼圖縮小並轉 WebP、頂點量化。
// 用法：node tools/optimize-models.mjs <輸入資料夾>　→ 輸出到 public/models/
// 輸入檔名對照見 MAP；原始檔保留在 神話封神\素材下載\（不進 Git）。
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import path from 'node:path'; import fs from 'node:fs';
const MAP = {
  yangjian_h: '凡身楊戩_3_anim.glb', yangjian_d: '神化楊戩_武器已綁定.glb', // 2026-12-06 起：原本誤當神化哪吒的檔案其實是神化楊戩（武器已綁定）
  daji_h: '凡身妲己.glb', daji_d: '神化妲己_3_anim.glb',
  nezha_h: '凡身哪吒_anim.glb', nezha_d: '神化哪吒_1_anim.glb', xiaotian: '嘯天犬_anim.glb',
  leizhenzi_h: '凡身雷震子_anim.glb', leizhenzi_d: '神化雷震子_1_anim.glb', pheasant_boss: '九頭雉雞精_anim.glb',
  aobing_h: '凡身敖炳_anim.glb', aobing_d: '神化敖炳_anim.glb', kui_boss: '夔_anim.glb',
  huangtianhua_h: '凡身黃天化_anim.glb', huangtianhua_d: '神化黃天化_anim.glb',
  yangjian_s: '獸神化楊戩_anim.glb', nezha_s: '獸神化哪吒_anim.glb', aobing_s: '獸神化敖炳_飛行_anim.glb', huangtianhua_s: '獸神化黃天化_anim.glb', leizhenzi_s: '獸神化雷震子_anim.glb', daji_s: '獸神化妲己_anim.glb', // 獸神化（G:\獸神化）
  villager_m: '村男1.glb', villager_f: '村女1.glb',
};
const src = process.argv[2] || '.'; const out = path.resolve('public/models'); fs.mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const [id, file] of Object.entries(MAP)) {
  if (only && !only.includes(id)) continue;
  const p = path.join(src, file); if (!fs.existsSync(p)) { console.warn('略過（找不到）', p); continue; }
  const doc = await io.read(p);
  const size = id.startsWith('villager') ? 512 : 1024;
  await doc.transform(dedup(), weld(), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82, slots: /^(?!normal)/ }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 90, slots: /normal/ }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
  await io.write(path.join(out, id + '.glb'), doc);
  console.log(id, (fs.statSync(path.join(out, id + '.glb')).size / 1e6).toFixed(2) + 'MB');
}
