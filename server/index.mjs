// 神話封神：自架伺服器（遊戲網頁＋四人連線）
// 用法：npm install && npm run build && npm start   → 打開 http://你的網址:3000
// ・提供 dist/ 裡的遊戲網頁（含 GM 編輯器 gm.html）
// ・WebSocket /coop：多人連線的房間轉發（每個房間最多 8 個連線，前 4 位是玩家、其餘觀戰）
// 環境變數：PORT（預設 3000）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!f.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': p.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
});

// ---- 房間轉發：每位玩家一份狀態，變更時轉給同房其他人 ----
const rooms = new Map(); let nextId = 1;
const wss = new WebSocketServer({ server, path: '/coop', maxPayload: 64 * 1024 });
wss.on('connection', (ws) => {
  const id = 'p' + (nextId++).toString(36) + Math.random().toString(36).slice(2, 6); let room = null;
  const send = (w, m) => { if (w.readyState === 1) w.send(JSON.stringify(m)); };
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'join' && !room) {
      const code = String(m.room || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8); if (!code) return;
      room = rooms.get(code) || new Map(); rooms.set(code, room);
      if (room.size >= 8) { send(ws, { t: 'full' }); ws.close(); return; }
      send(ws, { t: 'welcome', id, peers: [...room.entries()].map(([pid, c]) => ({ id: pid, p: c.p })) });
      room.set(id, { ws, p: {} }); ws.room = code;
    } else if (m.t === 'p' && room) {
      const me = room.get(id); if (!me) return; me.p = m.p || {};
      for (const [pid, c] of room) if (pid !== id) send(c.ws, { t: 'p', id, p: me.p });
    }
  });
  ws.on('close', () => { if (!room) return; room.delete(id); for (const c of room.values()) send(c.ws, { t: 'leave', id }); if (!room.size) rooms.delete(ws.room); });
});
server.listen(PORT, () => console.log(`神話封神 伺服器：http://localhost:${PORT}（連線：ws://localhost:${PORT}/coop）`));
