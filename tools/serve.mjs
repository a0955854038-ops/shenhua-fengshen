// 簡易靜態伺服器（測試與區域網路試玩用）：node tools/serve.mjs　預設 PORT=8766，服務 dist/
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(process.argv[2] || 'dist'), PORT = Number(process.env.PORT || 8766);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let p = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (url.pathname.endsWith('/')) p = path.join(p, 'index.html');
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
}).listen(PORT, () => console.log(`《神話封神》 http://localhost:${PORT}/`));
