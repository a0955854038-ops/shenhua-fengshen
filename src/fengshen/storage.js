// 《神話封神》存檔：使用獨立 key（fengshen.*.v1），不讀寫《機甲前線》的 mechfront.*。
// 每份資料都有 schemaVersion；版本不同時走 migrate()，讀檔失敗則回到預設值（不覆蓋原資料以外的東西）。
export const KEYS = { progress: 'fengshen.progress.v1', souls: 'fengshen.souls.v1', settings: 'fengshen.settings.v1', admin: 'fengshen.admin.v1', shenhun: 'fengshen.shenhun.v1', tut: 'fengshen.tut.v1' };
export const SCHEMA_VERSION = 1;
const DEFAULT_SETTINGS = { schemaVersion: SCHEMA_VERSION, quality: 'auto', volume: 70, camSens: 1, touchScale: 1, touchOpacity: 0.85, aimAssist: true };

function migrate(data, defaults) {
  if (!data || typeof data !== 'object') return { ...defaults };
  // 目前只有 v1；未來版本在這裡逐版轉換
  return { ...defaults, ...data, schemaVersion: SCHEMA_VERSION };
}
export function load(key, defaults) { try { return migrate(JSON.parse(localStorage.getItem(key) || 'null'), defaults); } catch (e) { return { ...defaults }; } }
export function save(key, data) { try { localStorage.setItem(key, JSON.stringify({ ...data, schemaVersion: SCHEMA_VERSION })); return true; } catch (e) { return false; } }
export const loadSettings = () => load(KEYS.settings, DEFAULT_SETTINGS);
export const saveSettings = (s) => save(KEYS.settings, s);
// 匯出／匯入（只處理 fengshen.* key）
export function exportAll() { const o = {}; for (const k of Object.values(KEYS)) { const v = localStorage.getItem(k); if (v != null) o[k] = JSON.parse(v); } return o; }
export function importAll(o) { for (const k of Object.values(KEYS)) if (o && o[k]) localStorage.setItem(k, JSON.stringify(o[k])); }
