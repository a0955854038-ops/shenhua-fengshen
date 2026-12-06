// 自訂背景音樂存放（IndexedDB「fengshen-music」）：GM 編輯器上傳 mp3／ogg／wav，遊戲同網域讀取。
const DB = 'fengshen-music', STORE = 'tracks';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), s = t.objectStore(STORE); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error); }); }
export async function listMusic() { const all = await tx('readonly', (s) => s.getAll()); return (all || []).map(({ id, name, size, added }) => ({ id, name, size, added })); }
export async function putMusic(file) { const id = 'm' + Date.now().toString(36); await tx('readwrite', (s) => s.put({ id, name: file.name, size: file.size, added: Date.now(), blob: file })); return id; }
export async function getMusic(id) { const r = await tx('readonly', (s) => s.get(id)); return r || null; }
export async function deleteMusic(id) { await tx('readwrite', (s) => s.delete(id)); }
