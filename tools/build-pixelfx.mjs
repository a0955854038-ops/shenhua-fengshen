// 像素特效圖集：用 pixelfx（MIT，https://github.com/patch-gg/pixelfx，devDependency 固定版本）渲染挑選的特效，
// 去掉前搖空白幀、裁掉透明邊、最多保留 MAXF 幀，輸出 public/vfx/pfx/<名稱>.png ＋ manifest.json（格數、幀率、錨點）。
// 用法：node tools/build-pixelfx.mjs
import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
import { loadEffect, renderFrames } from '../node_modules/pixelfx/tools/lib/fxlib.mjs';

const PINK = ['#14040e', '#3a0822', '#5a0b3a', '#8a1258', '#c01e7a', '#ff4aa0', '#ff8ac4', '#ffd0e8', '#ffffff'];
const GOLD = ['#140c02', '#3a2406', '#6a420a', '#a8680e', '#e09a1a', '#ffc83a', '#ffe47a', '#fff6c8', '#ffffff'];
// [pixelfx id, 遊戲內名稱, 選項, 前搖門檻（能量達最大值幾成才開始）, 最多幀數]
const EFFECTS = [
  ['impacts/hit-spark', 'hit', {}, 0.05, 12], ['impacts/crit-hit', 'crit', {}, 0.05, 16], ['impacts/ground-slam', 'slam', {}, 0.2, 20],
  ['holy/holy-pillar', 'holyPillar', {}, 0.2, 24], ['holy/sunburst', 'sunburst', {}, 0.2, 20], ['holy/smite', 'smite', {}, 0.3, 20],
  ['fire/flame-pillar', 'flamePillar', {}, 0.25, 24], ['fire/fire-ring', 'fireRing', {}, 0.2, 22],
  ['fire/spirit-flame', 'foxFlame', { palette: PINK }, 0.2, 20], ['arcane/magic-circle-cast', 'foxCircle', { palette: PINK }, 0.15, 24],
  ['lightning/lightning-strike', 'thunderStrike', { palette: GOLD }, 0.25, 20], ['lightning/thunderclap', 'thunderclap', { palette: GOLD }, 0.2, 20], ['lightning/zap-hit', 'zap', { palette: GOLD }, 0.05, 14],
  ['water/geyser', 'geyser', {}, 0.25, 22], ['water/splash', 'splash', {}, 0.1, 18],
  ['spawn/poof', 'poof', {}, 0.05, 18], ['explosions/big-explosion', 'bigBoom', {}, 0.15, 24], ['melee/spin-slash', 'spinSlash', {}, 0.05, 14],
];
const OUT = 'public/vfx/pfx'; fs.mkdirSync(OUT, { recursive: true });
const manifest = {};
for (const [id, name, options, thr, MAXF] of EFFECTS) {
  const fx = await loadEffect(id), r = renderFrames(fx, { bg: 'none', actor: false, options, seed: 3 });
  const { w, h } = r, energy = r.frames.map((f) => { let s = 0; for (let i = 3; i < f.clear.length; i += 4) s += f.clear[i]; return s; });
  const mx = Math.max(...energy); let a = energy.findIndex((e) => e >= mx * thr), b = energy.length - 1; while (b > a && energy[b] < mx * 0.04) b--;
  const step = Math.max(1, Math.ceil((b - a + 1) / MAXF)), idx = []; for (let i = a; i <= b; i += step) idx.push(i);
  // 所有保留幀的透明邊界（聯集）
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (const i of idx) { const c = r.frames[i].clear; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (c[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w - 1, x1 + 1); y1 = Math.min(h - 1, y1 + 1);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1, n = idx.length, cols = Math.max(1, Math.min(n, Math.floor(2048 / cw), Math.ceil(Math.sqrt(n * ch / cw)))), rows = Math.ceil(n / cols);
  const sheet = Buffer.alloc(cols * cw * rows * ch * 4);
  idx.forEach((fi, k) => { const c = r.frames[fi].clear, ox = (k % cols) * cw, oy = Math.floor(k / cols) * ch; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const s = ((y + y0) * w + x + x0) * 4, d = ((oy + y) * cols * cw + ox + x) * 4; sheet[d] = c[s]; sheet[d + 1] = c[s + 1]; sheet[d + 2] = c[s + 2]; sheet[d + 3] = c[s + 3]; } });
  await sharp(sheet, { raw: { width: cols * cw, height: rows * ch, channels: 4 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(OUT, name + '.webp'));
  const [OXo, OYo] = fx.meta.origin;
  manifest[name] = { id, cols, rows, n, w: cw, h: ch, fps: r.fps / step, pivot: [(OXo - x0) / cw, (OYo - y0) / ch], loop: !!fx.meta.loop };
  console.log(name.padEnd(14), `${n} 幀 ${cw}×${ch} → ${cols * cw}×${rows * ch}`, (fs.statSync(path.join(OUT, name + '.webp')).size / 1024).toFixed(0) + 'KB');
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest));
fs.copyFileSync('node_modules/pixelfx/LICENSE', path.join(OUT, 'PIXELFX_LICENSE.txt'));
fs.copyFileSync('node_modules/pixelfx/NOTICE.md', path.join(OUT, 'PIXELFX_NOTICE.txt'));
