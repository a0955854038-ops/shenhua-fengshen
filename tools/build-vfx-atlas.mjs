// 技能特效貼圖集：Kenney Particle Pack（CC0，https://github.com/Calinou/kenney-particle-pack）挑 16 張，
// 轉灰階（亮度當透明度，遊戲內再染色）、縮成 256px，拼成 4×4 的 1024×1024 圖 → public/vfx/vfx_atlas.png
// 用法：node tools/build-vfx-atlas.mjs <kenney_particle_pack 資料夾>
import sharp from 'sharp'; import path from 'node:path'; import fs from 'node:fs';
export const FRAMES = ['circle_02', 'circle_05', 'flame_05', 'fire_01', 'light_02', 'magic_03', 'muzzle_02', 'scorch_02', 'slash_02', 'smoke_04', 'spark_01', 'spark_05', 'star_06', 'star_09', 'trace_03', 'twirl_02'];
const src = process.argv[2]; if (!src) { console.error('請指定 Kenney Particle Pack 資料夾'); process.exit(1); }
const tiles = await Promise.all(FRAMES.map((n) => sharp(path.join(src, n + '.png')).flatten({ background: '#000' }).grayscale().resize(256, 256).raw().toBuffer()));
const out = Buffer.alloc(1024 * 1024);
tiles.forEach((t, i) => { const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 256; for (let y = 0; y < 256; y++) t.copy(out, (cy + y) * 1024 + cx, y * 256, y * 256 + 256); });
fs.mkdirSync('public/vfx', { recursive: true });
await sharp(out, { raw: { width: 1024, height: 1024, channels: 1 } }).png({ compressionLevel: 9 }).toFile('public/vfx/vfx_atlas.png');
fs.copyFileSync(path.join(src, 'LICENSE.txt'), 'public/vfx/KENNEY_LICENSE.txt');
console.log('public/vfx/vfx_atlas.png', fs.statSync('public/vfx/vfx_atlas.png').size, 'bytes');
