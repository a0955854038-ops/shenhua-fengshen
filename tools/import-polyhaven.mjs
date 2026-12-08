// 匯入 Poly Haven（CC0）素材：node tools/import-polyhaven.mjs <polyhaven_stage1.zip 或解壓後的資料夾>
//  • 貼圖：只取顏色、法線（OpenGL）、粗糙度三張（1K JPG 原檔），放到 public/assets/ph/textures/<id>/
//  • 模型：gltf → glb；高面數的（松樹苗等）用 meshoptimizer 簡化到目標三角形數；貼圖轉 WebP（1K）
//  • 產生 public/assets/ph/manifest.json，遊戲依此判斷哪些素材可用（沒有的就用程序化替代）
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, join, flatten } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import path from 'node:path'; import fs from 'node:fs'; import { execSync } from 'node:child_process'; import os from 'node:os';

const src = process.argv[2]; if (!src) { console.error('用法：node tools/import-polyhaven.mjs <zip 或資料夾>'); process.exit(1); }
let dir = src;
if (src.endsWith('.zip')) { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-')); execSync(`unzip -q -o "${src}" -d "${dir}"`); }
const OUT = path.resolve('public/assets/ph'); fs.mkdirSync(path.join(OUT, 'textures'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'models'), { recursive: true });
// 模型三角形上限（遊戲內實例化大量使用，必須輕量）
const TRI = { pine_sapling_small: 9000, fir_sapling: 9000, dead_tree_trunk: 6000, boulder_01: 4000, rock_moss_set_01: 6000, rock_moss_set_02: 6000, stone_01: 3000, rock_07: 3000, rock_09: 3000, tree_stump_01: 3000, shrub_02: 5000, shrub_03: 4000, shrub_04: 5000, weed_plant_02: 2500, dandelion_01: 2500, nettle_plant: 3000, fern_02: 3000, dry_branches_medium_01: 3000, wooden_barrels_01: 6000 };
const manifest = { source: 'Poly Haven (polyhaven.com), CC0 1.0', texExt: 'webp', textures: [], models: [] };

// 貼圖
const tdir = path.join(dir, 'textures');
if (fs.existsSync(tdir)) for (const id of fs.readdirSync(tdir)) {
  const o = path.join(OUT, 'textures', id); fs.mkdirSync(o, { recursive: true }); let n = 0;
  for (const map of ['Diffuse', 'nor_gl', 'Rough']) { const f = path.join(tdir, id, `${id}_${map}_1k.jpg`); if (fs.existsSync(f)) { await sharp(f).webp({ quality: map === 'nor_gl' ? 90 : 80 }).toFile(path.join(o, `${id}_${map}_1k.webp`)); n++; } } // 轉 WebP：體積約剩 1/3
  if (n === 3) manifest.textures.push(id); console.log('貼圖', id, n === 3 ? 'OK' : `缺 ${3 - n} 張`);
}
// HDRI
const hdir = path.join(dir, 'hdri'); if (process.env.PH_HDRI && fs.existsSync(hdir)) // 目前天空用程序化 Sky，HDRI 不打包（PH_HDRI=1 才複製）
  { fs.mkdirSync(path.join(OUT, 'hdri'), { recursive: true }); for (const f of fs.readdirSync(hdir)) { fs.copyFileSync(path.join(hdir, f), path.join(OUT, 'hdri', f)); manifest.hdri = 'hdri/' + f; } }
// 模型
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const mdir = path.join(dir, 'models');
if (fs.existsSync(mdir)) for (const id of fs.readdirSync(mdir)) {
  const gl = path.join(mdir, id, `${id}_1k.gltf`); if (!fs.existsSync(gl)) continue;
  try {
    const doc = await io.read(gl); const count = () => doc.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((a, p) => a + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
    const before = count(); await doc.transform(dedup(), flatten(), join(), weld({ tolerance: 0.0001 }));
    const target = TRI[id] || 6000; if (count() > target) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.max(0.005, target / count()), error: 0.02, lockBorder: false }));
    await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }));
    await io.write(path.join(OUT, 'models', `${id}.glb`), doc); manifest.models.push(id);
    console.log('模型', id, `${Math.round(before)} → ${Math.round(count())} 三角形`, (fs.statSync(path.join(OUT, 'models', `${id}.glb`)).size / 1048576).toFixed(2) + ' MB');
  } catch (e) { console.warn('模型失敗', id, e.message); }
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
fs.writeFileSync(path.join(OUT, 'LICENSE.txt'), 'All assets in this folder are from Poly Haven (https://polyhaven.com) and released under CC0 1.0 (public domain).\n');
console.log(`完成：貼圖 ${manifest.textures.length} 組、模型 ${manifest.models.length} 個 → public/assets/ph/`);
