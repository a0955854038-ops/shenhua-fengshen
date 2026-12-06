// 模組邊界：src/shared 只能用 three 或 shared 內部（底層不依賴遊戲）；src/fengshen 只能用 three、shared、fengshen
import fs from 'node:fs'; import path from 'node:path';
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const bad = [];
for (const f of files('src')) {
  const rel = f.split(path.sep).join('/'), src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/^\s*import[^'"]*['"]([^'"]+)['"]/gm)) {
    const spec = m[1], t = spec.startsWith('.') ? path.join(path.dirname(f), spec).split(path.sep).join('/') : spec, three = spec === 'three' || spec.startsWith('three/');
    if (rel.startsWith('src/shared/') && !three && !t.startsWith('src/shared/')) bad.push(`${rel} → ${spec}`);
    if (rel.startsWith('src/fengshen/') && !three && !t.startsWith('src/shared/') && !t.startsWith('src/fengshen/')) bad.push(`${rel} → ${spec}`);
  }
}
if (bad.length) { console.log('FAIL 模組邊界：\n' + bad.join('\n')); process.exit(1); }
console.log('PASS 模組邊界');
