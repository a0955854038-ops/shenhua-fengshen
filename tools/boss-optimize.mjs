// 神話封神 Boss（G:\神話封神Boss 的 Meshy 綁骨模型）：貼圖縮小轉 WebP、量化 → public/models/<id>.glb
// 用法：先 node tools/boss-anim.mjs 產生動作，再 node tools/boss-optimize.mjs <輸入資料夾或檔> <輸出資料夾> [id,id]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp'; import path from 'node:path'; import fs from 'node:fs';
export const BOSS_FILES = {
  kongxuan_boss: ['Meshy_AI_Peacock_Sovereign_20261212_animate.glb', '孔宣'],
  wenzhong_boss: ['Meshy_AI_Thunder_Sovereign_Concept_Art_20261212_animate.glb', '聞仲'],
  wenzhong_s2: ['Meshy_AI_Thunder_Emperor_s_Celestial_Kirin_20261212_animate.glb', '聞太師・騎墨麒麟（第二階段）'],
  qiongxiao_boss: ['新設計與重新設計/Meshy_AI_Golden_Phoenix_Empress_20261213_animate.glb', '瓊霄娘娘'],
  bixiao_boss: ['新設計與重新設計/Meshy_AI_Jade_Tempest_Empress_20261212_animate.glb', '碧霄娘娘'],
  yunxiao_boss: ['Meshy_AI_Celestial_Empress_of_the_Azure_Veil_20261212_animate.glb', '雲霄娘娘'],
  jinling_boss: ['Meshy_AI_Golden_Dragon_Empress_20261212_animate.glb', '金靈聖母'],
  kongxuan_s2: ['Meshy_AI_The_Jeweled_Phoenix_Majesty_20261212_animate.glb', '孔宣・五色神雀（第二階段）'],
  duobao_boss: ['Meshy_AI_Celestial_Pagoda_Guardian_20261212_animate.glb', '多寶道人'],
  tongtian_boss: ['Meshy_AI_Celestial_Sword_Sage_20261212_animate.glb', '通天教主'],
  tongtian_s2: ['Meshy_AI_Amethyst_Celestial_Guardian_20261212_animate.glb', '通天教主・紫黑劍龍（第二階段）'],
  pipa_boss: ['琵琶精.glb', '玉石琵琶精（第五關中頭目；使用者上傳，抱琵琶的女子）'],
};
if (process.argv[1].endsWith('boss-optimize.mjs')) {
  const src = process.argv[2], out = process.argv[3]; const only = process.argv[4] ? process.argv[4].split(',') : null; fs.mkdirSync(out, { recursive: true });
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  for (const [id, [file]] of Object.entries(BOSS_FILES)) {
    if (only && !only.includes(id)) continue; const p = fs.statSync(src).isDirectory() ? path.join(src, file) : src;
    const doc = await io.read(p);
    await doc.transform(dedup(), weld(), prune(),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82, slots: /^(?!normal)/ }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 90, slots: /normal/ }),
      quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
    await io.write(path.join(out, id + '.glb'), doc); console.log(id, (fs.statSync(path.join(out, id + '.glb')).size / 1e6).toFixed(2) + 'MB');
  }
}
