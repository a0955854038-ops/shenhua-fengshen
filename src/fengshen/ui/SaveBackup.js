// 存檔備份：把 fengshen.* 存檔（進度、角色、設定、GM 修改）匯出成檔案或備份碼，換裝置／清除資料後可還原。
import { exportAll, KEYS } from '../storage.js';

const PREFIX = 'FSSAVE1:';
const $ = (id) => document.getElementById(id);
const enc = (o) => PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
function dec(text) {
  text = (text || '').trim(); let o;
  if (text.startsWith(PREFIX)) o = JSON.parse(decodeURIComponent(escape(atob(text.slice(PREFIX.length).replace(/\s+/g, ''))))); // 備份碼
  else o = JSON.parse(text); // 備份檔（JSON）
  const data = o && o.game === 'fengshen' ? o.data : o;
  if (!data || typeof data !== 'object' || !Object.values(KEYS).some((k) => data[k])) throw new Error('不是神話封神的存檔');
  return data;
}
const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };
function summary(data) {
  const p = data[KEYS.progress] || {}, n = Object.keys(p).filter((k) => /^stage\d+$/.test(k) && p[k] && p[k].cleared).length;
  return `已通關 ${n} 關`;
}

export function setupSaveBackup() {
  const msg = (t, ok) => { const el = $('sbMsg'); el.textContent = t; el.style.color = ok ? '#9fe39f' : '#ffb0a0'; };
  const open = () => { $('sbCode').value = ''; msg(`目前存檔：${summary(exportAll())}`, true); $('saveBackup').style.display = 'flex'; };
  for (const id of ['sbOpen', 'pSave']) { const b = $(id); if (b) b.onclick = open; }
  $('sbClose').onclick = () => { $('saveBackup').style.display = 'none'; };
  $('sbDownload').onclick = () => {
    const blob = new Blob([JSON.stringify({ game: 'fengshen', savedAt: new Date().toISOString(), data: exportAll() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `神話封神存檔_${stamp()}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    msg('已下載備份檔，請放在安全的地方。', true);
  };
  $('sbCopy').onclick = async () => {
    const code = enc(exportAll()); $('sbCode').value = code; $('sbCode').select();
    try { await navigator.clipboard.writeText(code); msg('備份碼已複製，可以貼到記事本或傳給自己。', true); } catch (e) { msg('備份碼已顯示在下方，請長按／全選後複製。', true); }
  };
  const restore = (text) => {
    let data; try { data = dec(text); } catch (e) { msg('讀取失敗：' + (e.message === '不是神話封神的存檔' ? e.message : '備份碼或檔案格式不正確'), false); return; }
    if (!window.confirm(`要用這份備份（${summary(data)}）取代目前的存檔嗎？\n目前的進度會被覆蓋。`)) return;
    for (const k of Object.values(KEYS)) { if (data[k]) localStorage.setItem(k, JSON.stringify(data[k])); else localStorage.removeItem(k); }
    msg('已還原，重新載入中…', true); setTimeout(() => location.reload(), 600);
  };
  $('sbPaste').onclick = () => { const t = $('sbCode').value; if (!t.trim()) { msg('請先把備份碼貼到下方欄位。', false); return; } restore(t); };
  $('sbFile').onchange = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => restore(String(r.result)); r.readAsText(f); e.target.value = ''; };
}
