// GM 設定：GM 編輯器（gm.html）把修改存到 localStorage「fengshen.admin.v1」，遊戲啟動時套用；
// 遊戲開著時也會監聽 storage 事件即時套用（數值物件就地修改，敵人、技能、特效直接生效）。
// 儲存格式：{ schemaVersion, sections: { 區塊名: 完整的區塊值 } }；只存有改過的區塊，「恢復預設」就是刪掉該區塊。
import { FS_PLAYER, FS_COMBO, FS_SKILLS, FS_ENEMIES, FS_BOSS, FS_STAGE1, FS_STAGE2, FS_STAGE3, FS_STAGE4, FS_STAGE5, FS_STAGE6, FS_STAGE7, FS_STAGE8, FS_STAGE9, FS_STAGE10, FS_FX, FS_ANIM, FS_TEST, FS_RULES } from './config.js';
import { SOULS } from './souls/SoulCatalog.js';
import './souls/SuperForms.js'; // 獸神化資料（superTransform 等）
import { BGM_CONFIG } from './audio/Bgm.js';
import { KEYS, SCHEMA_VERSION } from './storage.js';

// 可編輯的區塊（GM 編輯器的分頁也依此建立）
export const SECTIONS = {
  player: { label: '主角基礎數值', target: FS_PLAYER },
  combo: { label: '人形三段普攻', target: FS_COMBO },
  skills: { label: '人形技能', target: FS_SKILLS },
  soul_yangjian: { label: '楊戩・神化與神化技能', target: SOULS.yangjian, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed'] },
  soul_daji: { label: '妲己・神化與神化技能', target: SOULS.daji, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed', 'humanSkillNames'] },
  soul_nezha: { label: '哪吒・神化與神化技能', target: SOULS.nezha, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed', 'humanSkillNames', 'unlockStage'] },
  soul_aobing: { label: '敖丙・神化與神化技能', target: SOULS.aobing, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed', 'humanSkillNames', 'unlockStage'] },
  soul_huangtianhua: { label: '黃天化・神化與神化技能', target: SOULS.huangtianhua, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed', 'humanSkillNames', 'unlockStage'] },
  soul_leizhenzi: { label: '雷震子・神化與神化技能', target: SOULS.leizhenzi, keys: ['transform', 'superTransform', 'combo', 'skillTree', 'transformed', 'humanSkillNames', 'unlockStage'] },
  enemies: { label: '妖獸', target: FS_ENEMIES },
  boss: { label: 'Boss（十關）', target: FS_BOSS },
  stage1: { label: '第一關關卡', target: FS_STAGE1 },
  stage2: { label: '第二關關卡', target: FS_STAGE2 },
  stage3: { label: '第三關關卡', target: FS_STAGE3 },
  stage4: { label: '第四關關卡', target: FS_STAGE4 },
  stage5: { label: '第五關關卡', target: FS_STAGE5 },
  stage6: { label: '第六關關卡', target: FS_STAGE6 },
  stage7: { label: '第七關關卡', target: FS_STAGE7 },
  stage8: { label: '第八關關卡', target: FS_STAGE8 },
  stage9: { label: '第九關關卡', target: FS_STAGE9 },
  stage10: { label: '第十關關卡', target: FS_STAGE10 },
  fx: { label: '技能特效', target: FS_FX },
  anim: { label: '角色動作', target: FS_ANIM },
  bgm: { label: '背景音樂', target: BGM_CONFIG },
  rules: { label: '神魂規則', target: FS_RULES },
  test: { label: '測試開關', target: FS_TEST },
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const pick = (o, keys) => (keys ? Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]])) : o);
// 預設值（模組載入當下的原始值）
export const DEFAULTS = Object.fromEntries(Object.entries(SECTIONS).map(([k, S]) => [k, clone(pick(S.target, S.keys))]));
export const current = (k) => clone(pick(SECTIONS[k].target, SECTIONS[k].keys));

// 就地覆寫：保留物件身分（其他模組持有的參考仍有效）；陣列整個換內容
function assignDeep(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (Array.isArray(v)) { if (!Array.isArray(dst[k])) dst[k] = []; const a = dst[k]; a.length = 0; for (const x of v) a.push(clone(x)); }
    else if (v && typeof v === 'object') { if (!dst[k] || typeof dst[k] !== 'object' || Array.isArray(dst[k])) dst[k] = {}; assignDeep(dst[k], v); }
    else dst[k] = v;
  }
}
// 移除預設沒有、覆寫也沒有的鍵（例如 GM 刪掉的動作覆寫）
function pruneTo(dst, shape) { for (const k of Object.keys(dst)) { if (!(k in shape)) delete dst[k]; else if (dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k]) && shape[k] && typeof shape[k] === 'object') pruneTo(dst[k], shape[k]); } }
function applySection(k, value) {
  const S = SECTIONS[k], T = S.target, base = clone(DEFAULTS[k]); const merged = value ? mergeShape(base, value) : base;
  if (Array.isArray(T)) { T.length = 0; for (const x of merged) T.push(x); return; }
  assignDeep(T, merged); if (!S.keys) pruneTo(T, merged);
}
function mergeShape(base, v) { if (Array.isArray(v) || !v || typeof v !== 'object' || !base || typeof base !== 'object' || Array.isArray(base)) return clone(v); const o = { ...base }; for (const [k, x] of Object.entries(v)) o[k] = k in base ? mergeShape(base[k], x) : clone(x); return o; }

export function loadAdmin() { try { const d = JSON.parse(localStorage.getItem(KEYS.admin) || 'null'); return d && d.sections ? d : { schemaVersion: SCHEMA_VERSION, sections: {} }; } catch (e) { return { schemaVersion: SCHEMA_VERSION, sections: {} }; } }
export function saveAdmin(d) { d.schemaVersion = SCHEMA_VERSION; d.savedAt = Date.now(); localStorage.setItem(KEYS.admin, JSON.stringify(d)); }
export function applyAdmin(d = loadAdmin()) { for (const k of Object.keys(SECTIONS)) { try { applySection(k, d.sections[k]); } catch (e) { console.warn('GM 設定套用失敗', k, e && e.message); } } return d; }
// 遊戲端：監聽 GM 編輯器的修改，即時套用
export function watchAdmin(onChange) { addEventListener('storage', (e) => { if (e.key === KEYS.admin) { applyAdmin(); onChange && onChange(); } }); }
