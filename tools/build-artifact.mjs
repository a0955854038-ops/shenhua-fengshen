// 線上試玩版建置：dist-artifact/（模型轉成 .glb.json，因為 artifact 不提供 .glb 檔案類型）
import { execSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
execSync('npx vite build --outDir dist-artifact', { stdio: 'inherit', env: { ...process.env, VITE_MODEL_EXT: '.glb.json' } });
const dir = 'dist-artifact/models';
for (const f of fs.readdirSync(dir)) if (f.endsWith('.glb')) { const b = fs.readFileSync(path.join(dir, f)); fs.writeFileSync(path.join(dir, f + '.json'), JSON.stringify({ data: b.toString('base64') })); fs.unlinkSync(path.join(dir, f)); }
console.log('dist-artifact ready');
