// 《神話封神》GM 編輯器：數值、關卡（妖獸配置地圖）、角色動作（GLB 動畫對照＋3D 預覽）、背景音樂（內建合成曲＋上傳）、技能特效（顏色＋即時預覽）
// 修改先存在草稿（draft），按「儲存並套用」寫入 localStorage「fengshen.admin.v1」；開著的遊戲分頁會即時套用。
import * as THREE from 'three';
import { SECTIONS, DEFAULTS, current, loadAdmin, saveAdmin, applyAdmin } from '../fengshen/admin.js';
import { FS_ENEMIES, FS_FX, FS_COMBO, hex, FS_STAGE4, FS_STAGE5, FS_STAGE6, FS_STAGE7, FS_STAGE8, FS_STAGE9 } from '../fengshen/config.js';
import { BGM_CONFIG, Bgm } from '../fengshen/audio/Bgm.js';
import { listMusic, putMusic, deleteMusic } from '../fengshen/audio/musicStore.js';
import { loadModel, GlbView, MODELS } from '../fengshen/entities/CharacterModels.js';
import { CombatFx } from '../fengshen/combat/Combat.js';
import { BOUNDS, STREAM, ALTAR, POND, BAMBOO } from '../fengshen/world/AncientVillage.js';
import { BOUNDS2 } from '../fengshen/world/EastSeaCoast.js';
import { BOUNDS3 } from '../fengshen/world/YanMountain.js';
import { BOUNDS4, GRAVES } from '../fengshen/world/XuanyuanTomb.js';
import { BOUNDS5 } from '../fengshen/world/Zhaoge.js';
import { BOUNDS_P2 } from '../fengshen/world/Part2Base.js';

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const getP = (o, p) => p.reduce((a, k) => (a == null ? undefined : a[k]), o);
const setP = (o, p, v) => { const last = p[p.length - 1]; getP(o, p.slice(0, -1))[last] = v; };

// ---- 欄位中文名稱 ----
const L = {
  unit: '1 單位神魂（＝1 顆回魂丹）', start: '新存檔初始神魂', superMul: '獸神化消耗(單位)', deathMul: '死亡消耗(單位)', superCdMul: '獸神化冷卻倍率', retryMin: '耗盡後重來至少給', coopHpAdd: '連線每多 1 人妖怪體力加成', gain: '神魂獲得', hpPerSoul: '小怪每幾點體力＝1 神魂', bossHpPerSoul: 'Boss／頭目每幾點體力＝1 神魂', stageBonus: '每關加成', clear: '過關獎勵', clearPerStage: '過關獎勵每關增加',
  hp: '體力', atk: '攻擊力', def: '防禦', crit: '暴擊率', critMul: '暴擊倍率', walk: '走路速度', run: '奔跑速度', runAfter: '自動奔跑延遲(秒)', turn: '轉身速度', radius: '碰撞半徑', height: '身高(公尺)',
  jumpV: '跳躍力', gravity: '重力', dodge: '閃避', dist: '距離', dur: '持續(秒)', iframes: '無敵時間(秒)', cd: '冷卻(秒)', block: '格擋', reduce: '減傷比例', arcDeg: '角度(°)', moveMul: '移動倍率',
  hurtStun: '受擊硬直(秒)', respawn: '重生點 / 秒數', name: '名稱', hitStart: '判定開始(秒)', hitEnd: '判定結束(秒)', range: '範圍', mul: '傷害倍率', lunge: '前衝', knock: '擊退', stun: '硬直(秒)', buffer: '連段緩衝(秒)',
  heavy: '重擊', id: '代號', key: '按鍵', dash: '突進距離', multiHit: '段數', castAt: '施放時間(秒)', projectile: '投射物', speed: '速度', pierce: '穿透', mark: '標記', time: '持續(秒)', nova: '範圍光刃', unlockLevel: '解鎖等級',
  transform: '神化', power: '（已停用）', startDur: '變身時間(秒)', duration: '神化時間(秒)', endDur: '解除時間(秒)', cooldown: '冷卻(秒)', dr: '受傷減免(0~1)', atkMul: '攻擊倍率', defAdd: '防禦加成', speedMul: '速度倍率', hpMul: '血量倍率',
  transformed: '神化體型', combo: '神化三段普攻', skillTree: '神化技能', humanSkillNames: '人形技能名稱', windup: '前搖(秒)', recover: '收招(秒)', aggro: '發現距離', leash: '追擊上限', poise: '霸體 / 破防值', reward: '神力獎勵',
  color: '顏色', keep: '保持距離', fly: '飛行高度', orb: '火球', life: '存在(秒)', aoe: '範圍攻擊半徑', scale: '放大倍率', base: '基本型', stagger: '破防時間(秒)', phase2: '第二階段', at: '時機', windupMul: '前搖倍率',
  summon: '召喚', moves: '招式', claw: '狐爪', foxfire: '狐火彈幕', storm: '九尾旋風', blink: '魅影瞬移', count: '發數', count2: '二階段發數', spread: '散射角(°)', daji: '神化妲己',
  roamers: '開場妖獸', areas: '區域', objective: '目標文字', zone: '區域範圍 z（北界, 南界）', barrierZ: '結界位置 z', waves: '波次', text: '出現提示', spawns: '妖獸（種類, x, z）',
  unlockAll: '測試：角色選擇顯示全部角色', unlockStage: '通過第幾關後解鎖', nezha: '哪吒', leizhenzi: '雷震子', aobing_soul: '敖丙', test: '測試開關',
  pixelfx: '像素動畫特效（pixelfx）', scale: '大小倍率',
  vfx: '粒子技能特效（Kenney Particle Pack）', density: '粒子數量倍率', size: '粒子大小倍率', element: '屬性粒子（light／fox／fire／thunder）', elemColor: '屬性粒子顏色',
  glow: '神化微光顏色', glowStrength: '微光強度', clip: '動畫片段', default: '預設', enabled: '開啟', master: '總音量', fade: '淡入淡出(秒)', minor: '小調', density: '旋律密度', drums: '鼓量', zheng: '古箏', flute: '笛', pad: '氛圍墊音', bass: '低音', seed: '旋律種子', bpm: '速度 BPM', root: '主音 MIDI',
  human: '人形', souls: '神化特效', slash: '刀光', skill: '技能刀光', spin: '迴旋斬', wave: '氣勁波', waveScale: '氣勁波大小', transformPillar: '神化光柱', nova1: '大招光刃（外）', nova2: '大招光刃（內）', burst: '神化爆發環', pillar: '光柱',
  common: '共用', slashOpacity: '刀光不透明度', slashLife: '刀光時間(秒)', slashScale: '刀光大小', sparkNormal: '命中火花', sparkCrit: '暴擊火花', sparkCount: '火花數量', enemyOrb: '妖獸火球', boss: 'Boss', main: '主色', warn: '預警色',
  camera: '鏡頭', shake: '震動倍率', hitstop: '命中停頓(秒)', hitstopCrit: '暴擊停頓(秒)', yangjian: '楊戩', shrimp: '蝦兵', shrimpElite: '蝦兵統領', crab: '蟹將', jelly: '水母精', jellyElite: '水母妖后', wolf: '雷狼', wolfElite: '雷狼王', thunderSpirit: '雷靈', rockGolem: '雷岩傀', aobing: '敖丙', kui: '雷獸夔', jiangshi: '殭屍', jiangshiElite: '殭屍將軍', skeleton: '骷髏兵', skeletonElite: '骷髏將', ghost: '怨靈', ghostElite: '厲鬼', stele: '鎮妖封印碑', soldier: '商軍甲士', soldierElite: '商軍百夫長', archer: '商軍弓手', fox: '妖狐', foxElite: '玉面狐', ironGuard: '鐵甲衛', pheasant: '九頭雉雞精', peacockSpirit: '孔雀翎靈', taoist: '截教門人', taoistMage: '截教術士', taoistElite: '截教真傳', fairyMaid: '三霄侍女', formationGolem: '陣中力士', sandGolem: '黃沙力士', riverCrab: '黃河蟹妖', swordSpirit: '劍靈', swordSpiritElite: '誅仙劍魄', heavenGolem: '金甲力士', eye: '陣眼', supplyCart: '糧草車', lamp: '九曲燈台', kongxuan: '孔宣', wenzhong: '聞太師', yunxiao: '雲霄娘娘', qiongxiao: '瓊霄娘娘', bixiao: '碧霄娘娘', zhuxian: '誅仙劍', luxian: '戮仙劍', xianxian: '陷仙劍', juexian: '絕仙劍', duobao: '多寶道人', jinling: '金靈聖母', tongtian: '通天教主', shield: '五色神光護體', reduce: '減傷比例', anchor: '離門最遠距離', rainbow: '五色彈幕', hazard: '區域危險', radius: '半徑', delay: '預警秒數', eyes: '陣眼位置', spots: '四劍位置', steleType: '目標種類', points: '出現點', vcol: '模型顏色', weapon: '法寶', view: '模型', pipa: '玉石琵琶精', jiuwei: '九尾妖狐（最終）', phase3: '第三階段', count3: '數量（第三階段）', steles: '封印碑位置', rise: '墳中爬出', every: '間隔(秒)', pool: '出現種類', duration: '守住秒數', gates: '出兵點', perWave: '每次數量', miniboss: '中頭目', static: '不會移動', tails: '尾巴數', eye: '眼睛色', orbColor: '彈丸色', orbs: '彈幕', charge: '直線衝鋒', spouts: '腳下爆發（水柱／落雷）', dist: '距離', width: '寬度', ai: '招式選擇權重', near: '近距離', mid: '中距離', far: '遠距離', warn: '預警色', model: '模型', boss: 'Boss 設定', kind: 'Boss 種類', pos: 'Boss 位置', trigger: '觸發位置 z', checkpoint: 'Boss 戰重生點', accent: '輔助色', imp: '山魈小妖', brute: '石甲妖', wisp: '幽冥鬼火', impElite: '山魈頭目', wispElite: '幽冥鬼王', 'yangjian_h': '凡身楊戩',
};
const lab = (k) => L[k] || k;
const ENEMY_COLORS = { imp: '#6aa84f', brute: '#a89a8a', wisp: '#5fb8ff', impElite: '#ff6a4a', wispElite: '#b06aff', shrimp: '#e0603a', shrimpElite: '#a02a2a', crab: '#c8402a', jelly: '#6ac8ff', jellyElite: '#b070ff', wolf: '#8a9ab2', wolfElite: '#3a4458', thunderSpirit: '#ffe14a', rockGolem: '#7a8090', jiangshi: '#4a6a9a', jiangshiElite: '#a02a4a', skeleton: '#e8e0c8', skeletonElite: '#b09a6a', ghost: '#7affc8', ghostElite: '#c84aff', soldier: '#b08a4a', soldierElite: '#ffd34a', archer: '#8a6a4a', fox: '#ff8a4a', foxElite: '#ffd0e0', ironGuard: '#8a7a6a', peacockSpirit: '#3ad8b0', taoist: '#5a6aaa', taoistMage: '#a06ac8', taoistElite: '#2a2a4a', fairyMaid: '#ff9ac8', formationGolem: '#6a5a8a', sandGolem: '#d8b878', riverCrab: '#b89a4a', swordSpirit: '#d8e0ff', swordSpiritElite: '#ff8a9a', heavenGolem: '#e8c050' };

// ---- 草稿狀態 ----
let saved = loadAdmin(); applyAdmin(saved);
let draft = {}, savedState = {};
const snapshot = () => { for (const k of Object.keys(SECTIONS)) { draft[k] = current(k); } savedState = clone(draft); };
snapshot();
const applyDraft = () => applyAdmin({ sections: Object.fromEntries(Object.entries(draft).filter(([k, v]) => !eq(v, DEFAULTS[k]))) });
function edited(k) { applyDraft(); status(); if (TABS[tab] && TABS[tab].live) TABS[tab].live(); }
function status() {
  const dirty = Object.keys(SECTIONS).filter((k) => !eq(draft[k], savedState[k]));
  const s = $('status'); s.textContent = dirty.length ? `未儲存：${dirty.map((k) => SECTIONS[k].label).join('、')}` : (saved.savedAt ? `已儲存 ${new Date(saved.savedAt).toLocaleTimeString()}` : '目前全部是預設值'); s.className = dirty.length ? 'dirty' : '';
  for (const b of document.querySelectorAll('nav button[data-k]')) { const k = b.dataset.k; b.querySelector('i').textContent = (SECTIONS[k] && !eq(draft[k], DEFAULTS[k])) ? '●' : ''; }
}
function save() {
  const sections = {}; for (const k of Object.keys(SECTIONS)) if (!eq(draft[k], DEFAULTS[k])) sections[k] = draft[k];
  saved = { sections }; saveAdmin(saved); savedState = clone(draft); status();
}

// ---- 通用表單 ----
const EDITABLE_ARR = /^(roamers|areas|waves|spawns|summon)$/;
function field(k, path, v, def) {
  const key = path[path.length - 1], chg = def !== undefined && !eq(v, def);
  const set = (x) => { setP(draft[k], path, x); edited(k); wrap.classList.toggle('chg', def !== undefined && !eq(x, def)); };
  let inp;
  if (typeof v === 'boolean') inp = h('input', { type: 'checkbox', checked: v, onchange: (e) => set(e.target.checked) });
  else if (typeof v === 'number' && key === 'color') inp = h('input', { type: 'color', value: '#' + v.toString(16).padStart(6, '0'), oninput: (e) => set(hex(e.target.value)) });
  else if (typeof v === 'number') inp = h('input', { type: 'number', step: 'any', value: v, onchange: (e) => { const n = parseFloat(e.target.value); if (Number.isFinite(n)) set(n); } });
  else if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) inp = h('input', { type: 'color', value: v, oninput: (e) => set(e.target.value) });
  else if (key === 'at') { inp = h('select', { onchange: (e) => set(e.target.value) }, h('option', { value: 'enter', selected: v === 'enter' }, '進入區域時'), h('option', { value: 'clear', selected: v === 'clear' }, '區域清空後（增援）')); }
  else inp = h('input', { type: 'text', value: v, onchange: (e) => set(e.target.value) });
  const wrap = h('label', { class: 'f' + (chg ? ' chg' : '') }, h('span', {}, lab(key)), inp);
  return wrap;
}
function tupleRow(k, path, arr, onDel) {
  const set = (i, x) => { getP(draft[k], path)[i] = x; edited(k); };
  const kids = arr.map((v, i) => typeof v === 'string' && i === 0 && FS_ENEMIES[v] !== undefined
    ? h('select', { onchange: (e) => set(i, e.target.value) }, Object.keys(FS_ENEMIES).map((t) => h('option', { value: t, selected: t === v }, `${lab(t)}`)))
    : typeof v === 'number' ? h('input', { type: 'number', step: 'any', value: v, onchange: (e) => { const n = parseFloat(e.target.value); if (Number.isFinite(n)) set(i, n); } })
      : h('input', { type: 'text', value: v, onchange: (e) => set(i, e.target.value) }));
  return h('div', { class: 'tuple' }, kids, onDel && h('button', { onclick: onDel, title: '刪除' }, '✕'));
}
function form(k, obj, path = [], key = null) {
  const def = getP(DEFAULTS[k], path);
  if (Array.isArray(obj)) {
    const canEdit = key && EDITABLE_ARR.test(key);
    const fs = h('fieldset', {}, h('legend', {}, lab(key)));
    if (obj.length && Array.isArray(obj[0]) || (canEdit && key !== 'areas' && key !== 'waves')) { // 妖獸清單 [種類, x, z]
      obj.forEach((t, i) => fs.append(tupleRow(k, [...path, i], t, () => { getP(draft[k], path).splice(i, 1); edited(k); rerender(); })));
      fs.append(h('button', { onclick: () => { const a = getP(draft[k], path); a.push(a.length ? clone(a[a.length - 1]) : ['imp', 0, 0]); edited(k); rerender(); } }, '＋ 新增妖獸'));
      return fs;
    }
    if (obj.every((x) => typeof x !== 'object')) return h('label', { class: 'f' + (!eq(obj, def) ? ' chg' : '') }, h('span', {}, lab(key)), tupleRow(k, path, obj));
    obj.forEach((it, i) => {
      const sub = form(k, it, [...path, i], null); const lg = sub.querySelector('legend');
      lg.textContent = `${lab(key)} ${i + 1}${it.name ? '・' + it.name : it.id ? '・' + it.id : it.text ? '・' + it.text : ''}`;
      if (canEdit) lg.append(' ', h('button', { onclick: () => { getP(draft[k], path).splice(i, 1); edited(k); rerender(); } }, '刪除'));
      fs.append(sub);
    });
    if (canEdit) fs.append(h('button', { onclick: () => { const a = getP(draft[k], path); a.push(clone(a[a.length - 1] || {})); edited(k); rerender(); } }, `＋ 新增${lab(key)}`));
    return fs;
  }
  const fs = h('fieldset', {}, h('legend', {}, key ? lab(key) : SECTIONS[k].label)); const grid = h('div', { class: 'grid' }); fs.append(grid);
  for (const [kk, v] of Object.entries(obj)) { if (v === null || typeof v !== 'object') grid.append(field(k, [...path, kk], v, getP(def, [kk]))); }
  for (const [kk, v] of Object.entries(obj)) { if (v && typeof v === 'object') fs.append(form(k, v, [...path, kk], kk)); }
  return fs;
}

// ---- 分頁 ----
const DESC = {
  rules: '神魂規則：神魂跨關累積，攻擊敵人依打掉的體力比例慢慢累積。神化扣 1 單位、獸神化扣「獸神化消耗」單位、倒下扣「死亡消耗」單位；倒下時神魂不足 1 單位就真正陣亡（神魂耗盡）。回魂丹＝神魂 ÷ 1 單位。',
  player: '主角（楊戩、妲己共用）的基礎數值。傷害公式：max(1, 攻擊力 × 倍率 − 防禦)。',
  combo: '人形三段普攻：判定時間內以扇形掃掠命中；「重擊」可打出石甲妖、Boss 的硬直。',
  skills: '人形三個技能（1／2／3 鍵）。', soul_yangjian: '楊戩神化：神化時間、冷卻、倍率，與神化後的普攻、技能。', soul_daji: '妲己神化與技能（人形技能名稱也在這裡）。',
  enemies: '五種妖獸（含精英：山魈頭目、幽冥鬼王）。霸體 0＝輕擊就會硬直、1＝只有重擊才會。', boss: '三個關卡 Boss（神化妲己、敖丙、雷獸夔）的體力、招式、招式選擇權重與第二階段。破防值＝累積傷害達最大體力的比例時踉蹌。',
  stage2: '第二關關卡「東海龍威」：市集、東海之濱、海上棧道三區，Boss 敖丙。點地圖新增妖獸、Shift＋點擊刪除。藍色＝海（不可走）。',
  stage3: '第三關關卡「燕山雷鳴」：荒村、松林古道、雷鳴峽谷三區，Boss 雷獸夔。點地圖新增妖獸、Shift＋點擊刪除。',
  stage4: '第四關關卡「軒轅妖穴」：荒墳林、封印碑林（摧毀三座封印碑，碑在時殭屍會從墳裡不斷爬出）、墓道，Boss 九頭雉雞精。紅方塊＝封印碑、灰點＝墳。',
  stage5: '第五關關卡「朝歌摘星樓」（最終章）：朝歌大街、午門廣場（守門 90 秒）、九間殿前（中頭目玉石琵琶精），最終 Boss 九尾妖狐（三階段）。橘點＝守門戰出兵點。',
  stage6: '第六關「金雞嶺」：嶺下營寨、糧草營（燒毀 3 輛糧草車）、嶺上關隘（火箭雨），Boss 孔宣（五色神光：正面減傷，要繞背）。',
  stage7: '第七關「十絕陣」：天絕陣（落雷）、地烈陣（4 座陣眼）、紅水陣（水柱），Boss 聞太師（陣心 4 座陣眼，每座減傷 20%）。',
  stage8: '第八關「九曲黃河陣」：黃河渡口（水柱）、黃沙古道（沙暴守 90 秒）、九曲燈陣（熄滅 4 座燈台），Boss 三霄娘娘（三位同時）。',
  stage9: '第九關「誅仙陣」：誅仙門（劍雨）、戮仙門（中頭目多寶道人）、陷仙門（陣眼＋劍雨），Boss 誅仙四劍（四把同時，各守一門）。',
  stage10: '第十關「封神台」（第二部最終章）：南天門、雲海天橋（守 105 秒）、封神台前（中頭目金靈聖母），最終 Boss 通天教主（三階段）。',
  stage1: '第一關關卡：開場妖獸、三個區域（結界、伏兵、精英增援）。點地圖可新增妖獸、Shift＋點擊刪除最近的妖獸。',
  test: '開發測試用。「顯示全部角色」打開時哪吒、雷震子可以直接選；關掉後依關卡解鎖（目前只有第一關，所以會顯示上鎖）。',
  soul_nezha: '哪吒神化與技能。', soul_leizhenzi: '雷震子神化與技能。', soul_aobing: '敖丙神化與技能（第二關打敗他之後加入）。', soul_huangtianhua: '黃天化神化與技能（八角玉銅錘；第二部起加入）。',
  fx: '技能特效顏色與大小、命中停頓、鏡頭震動。右側可即時預覽。', anim: '每個角色模型的「遊戲動作 → 動畫片段」對照與播放速度。右側 3D 預覽。', bgm: '各場景的背景音樂（內建程式合成曲，或上傳自己的音樂檔），可調音量與曲風參數。',
};
let tab = 'player';
const TABS = {};
const NAV = [['數值', ['player', 'combo', 'skills', 'soul_yangjian', 'soul_daji', 'soul_nezha', 'soul_leizhenzi', 'soul_aobing', 'soul_huangtianhua', 'enemies', 'boss', 'rules']], ['關卡', ['stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'stage6', 'stage7', 'stage8', 'stage9', 'stage10']], ['表現', ['anim', 'fx', 'bgm']], ['其他', ['test']]];
function buildNav() {
  const n = $('nav'); n.innerHTML = '';
  for (const [g, ks] of NAV) { n.append(h('div', { class: 'grp' }, g)); for (const k of ks) n.append(h('button', { 'data-k': k, class: k === tab ? 'on' : '', onclick: () => { tab = k; buildNav(); rerender(); } }, SECTIONS[k].label, h('i'))); }
  status();
}
function rerender() {
  const m = $('main'), y = scrollY; disposePreview(); m.innerHTML = '';
  m.append(h('h2', {}, SECTIONS[tab].label), h('p', { class: 'desc' }, DESC[tab] || ''));
  (TABS[tab] && TABS[tab].render ? TABS[tab].render(m) : m.append(form(tab, draft[tab])));
  scrollTo(0, y);
}

// ---- 共用 3D 預覽 ----
let pv = null;
function makePreview(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a2430);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a5638, 1.4)); const d = new THREE.DirectionalLight(0xffe0b0, 1.6); d.position.set(4, 8, 5); scene.add(d);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshLambertMaterial({ color: 0x5c7a45 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  scene.add(new THREE.GridHelper(24, 24, 0x8a9a70, 0x6a7a55));
  const cam = new THREE.PerspectiveCamera(40, 4 / 3, 0.1, 200);
  const p = { r, scene, cam, yaw: 0.6, dist: 5, look: 1, spin: true, upd: [], alive: true, last: performance.now() };
  canvas.addEventListener('pointerdown', (e) => { p.drag = e.clientX; p.spin = false; });
  addEventListener('pointerup', () => { p.drag = null; });
  addEventListener('pointermove', (e) => { if (p.drag != null) { p.yaw -= (e.clientX - p.drag) * 0.01; p.drag = e.clientX; } });
  canvas.addEventListener('wheel', (e) => { p.dist = Math.min(40, Math.max(2, p.dist * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
  const loop = (now) => {
    if (!p.alive) return; const dt = Math.min(0.1, (now - p.last) / 1000); p.last = now;
    const w = canvas.clientWidth, hh = canvas.clientHeight; if (w && (canvas.width !== Math.round(w * r.getPixelRatio()))) { r.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
    if (p.spin) p.yaw += dt * 0.4; cam.position.set(Math.sin(p.yaw) * p.dist, p.look + p.dist * 0.35, Math.cos(p.yaw) * p.dist); cam.lookAt(0, p.look, 0);
    for (const f of p.upd) f(dt); r.render(scene, cam); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop); pv = p; return p;
}
function disposePreview() { if (pv) { pv.alive = false; pv.r.dispose(); pv = null; } }

// ---- 關卡：地圖 ----
const stageTab = (key, B0, bg) => ({
  render(m) {
    const canvas = h('canvas', { class: 'view', width: 460, height: 674, style: `aspect-ratio: ${B0.maxX - B0.minX} / ${B0.maxZ - B0.minZ}; cursor: crosshair` });
    const targets = [['roamers', '開場妖獸', ['roamers']]]; draft[key].areas.forEach((A, i) => (A.waves || []).forEach((W, j) => targets.push([`a${i}w${j}`, `${A.name}・${W.at === 'clear' ? '增援' : '伏兵'} ${j + 1}`, ['areas', i, 'waves', j, 'spawns']])));
    const selT = h('select', {}, targets.map(([id, n]) => h('option', { value: id }, n))), selE = h('select', {}, Object.keys(FS_ENEMIES).map((t) => h('option', { value: t }, lab(t))));
    const W = B0.maxX - B0.minX, H = B0.maxZ - B0.minZ, toC = (x, z) => [(x - B0.minX) / W * canvas.width, (z - B0.minZ) / H * canvas.height], toW = (cx, cy) => [cx / canvas.width * W + B0.minX, cy / canvas.height * H + B0.minZ];
    const draw = () => {
      const c = canvas.getContext('2d'), S = draft[key]; c.fillStyle = '#3e5a32'; c.fillRect(0, 0, canvas.width, canvas.height);
      const rect = (x0, z0, x1, z1, col) => { const [a, b] = toC(x0, z0), [cx, d] = toC(x1, z1); c.fillStyle = col; c.fillRect(a, b, cx - a, d - b); };
      const circ = (x, z, r, col, fill = true) => { const [a, b] = toC(x, z); c.beginPath(); c.arc(a, b, r / W * canvas.width, 0, 7); if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.stroke(); } };
      S.areas.forEach((A, i) => { rect(-34, A.zone[0], 34, A.zone[1], ['#ffffff10', '#ffd9a010', '#ff9ac010'][i % 3]); const [a, b] = toC(-33, A.zone[1] - 3); c.fillStyle = '#ffe3a0'; c.font = '12px sans-serif'; c.fillText(`${i + 1}. ${A.name}`, a, b); });
      bg(c, rect, circ);
      c.setLineDash([6, 4]); c.lineWidth = 2; S.areas.forEach((A) => { const [a, b] = toC(B0.minX, A.barrierZ), [d] = toC(B0.maxX, 0); c.strokeStyle = '#ffb04a'; c.beginPath(); c.moveTo(a, b); c.lineTo(d, b); c.stroke(); }); c.setLineDash([]);
      const dot = ([t, x, z], shape) => { const [a, b] = toC(x, z); c.fillStyle = ENEMY_COLORS[t] || '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); if (shape === 'sq') c.rect(a - 4, b - 4, 8, 8); else c.arc(a, b, FS_ENEMIES[t] && FS_ENEMIES[t].base ? 5.5 : 4, 0, 7); c.fill(); c.stroke(); if (shape === 'ring') { c.strokeStyle = '#fff'; c.beginPath(); c.arc(a, b, 7, 0, 7); c.stroke(); } };
      S.roamers.forEach((s) => dot(s)); S.areas.forEach((A) => (A.waves || []).forEach((Wv) => (Wv.spawns || []).forEach((s) => dot(s, Wv.at === 'clear' ? 'sq' : 'ring'))));
      const [sx, sy] = toC(0, 52); c.fillStyle = '#ffd9a0'; c.beginPath(); c.moveTo(sx, sy - 7); c.lineTo(sx - 6, sy + 5); c.lineTo(sx + 6, sy + 5); c.fill();
    };
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect(), [x, z] = toW((e.clientX - r.left) / r.width * canvas.width, (e.clientY - r.top) / r.height * canvas.height);
      const all = [['roamers']]; draft[key].areas.forEach((A, i) => (A.waves || []).forEach((W2, j) => all.push(['areas', i, 'waves', j, 'spawns'])));
      if (e.shiftKey) { let best = null, bd = 4; for (const p of all) getP(draft[key], p).forEach((s, i) => { const d = Math.hypot(s[1] - x, s[2] - z); if (d < bd) { bd = d; best = [p, i]; } }); if (best) { getP(draft[key], best[0]).splice(best[1], 1); edited(key); rerender(); } return; }
      const t = targets.find((q) => q[0] === selT.value); getP(draft[key], t[2]).push([selE.value, Math.round(x), Math.round(z)]); edited(key); rerender();
    });
    const total = draft[key].roamers.length + draft[key].areas.reduce((a, A) => a + (A.waves || []).reduce((b, Wv) => b + (Wv.spawns || []).length, 0), 0);
    const legend = h('div', { class: 'legend' }, Object.keys(ENEMY_COLORS).map((t) => h('span', {}, h('b', { style: `background:${ENEMY_COLORS[t]}` }), lab(t))), h('span', {}, '○ 伏兵　□ 增援　虛線＝結界'));
    m.append(h('div', { class: 'two' }, h('div', {}, form(key, draft[key])), h('div', { class: 'sticky' },
      h('div', { class: 'row' }, '點地圖新增到', selT, selE), canvas, legend, h('p', { class: 'desc' }, `妖獸總數：${total}（＋Boss）。北方（上）是天壇，南方（下）是村口 ▲。`))));
    draw(); this.live = draw;
  },
});

TABS.stage1 = stageTab('stage1', BOUNDS, (c, rect, circ) => { rect(BAMBOO.minX, BAMBOO.minZ, BAMBOO.maxX, BAMBOO.maxZ, '#5a8a3a55'); rect(-2.5, -120, 2.5, 60, '#a48a62'); rect(BOUNDS.minX, STREAM.z - STREAM.half, BOUNDS.maxX, STREAM.z + STREAM.half, '#3f7fa8'); circ(POND.x, POND.z, POND.r, '#4a8a8a'); rect(-15, -86, 15, -70, '#c4bcae'); circ(ALTAR.x, ALTAR.z, ALTAR.r, '#c8c0b0'); circ(0, -129, 1.6, '#ff7ab0'); });
TABS.stage2 = stageTab('stage2', BOUNDS2, (c, rect, circ) => { rect(-70, -58, 70, 0, '#e2cf9a'); rect(-70, -400, 70, -58, '#2f7aa8'); rect(-4, -124, 4, -58, '#9a9488'); rect(-21, -167, 21, -125, '#a8a294'); rect(-70, 44.5, 70, 47.5, '#8a8478'); rect(-3, -10, 3, 46, '#a8a090'); circ(0, -150, 1.8, '#7ad8ff'); });
TABS.stage3 = stageTab('stage3', BOUNDS3, (c, rect, circ) => { c.fillStyle = '#2e3a2a'; rect(-60, -186, 60, 62, '#34402e'); rect(-3, -126, 3, 60, '#6a5a44'); rect(-60, -118, -12, -56, '#4a4e52'); rect(12, -118, 60, -56, '#4a4e52'); circ(0, -152, 22, '#7a7468'); circ(0, -152, 1.8, '#fff36a'); });

TABS.stage4 = stageTab('stage4', BOUNDS4, (c, rect, circ) => { rect(-60, -186, 60, 62, '#2e2e26'); rect(-2, -122, 2, 60, '#5a5850'); rect(-60, -120, -11, -62, '#4a4640'); rect(11, -120, 60, -62, '#4a4640'); for (const [x, z] of GRAVES) circ(x, z, 1.2, '#6a5a44'); for (const [x, z] of FS_STAGE4.areas[1].steles) rect(x - 1.2, z - 0.8, x + 1.2, z + 0.8, '#ff3a5a'); circ(0, -152, 22, '#4a4842'); circ(0, -152, 1.8, '#ff7a3a'); });
TABS.stage5 = stageTab('stage5', BOUNDS5, (c, rect, circ) => { rect(-60, -186, 60, 62, '#4a3a32'); rect(-6, -5, 6, 62, '#6a5e54'); rect(-35, -58, 35, -2, '#7a6e64'); rect(-35, -62, -5, -58, '#9a2a22'); rect(5, -62, 35, -58, '#9a2a22'); rect(-40, -76, 40, -72, '#2a4a5a'); rect(-3, -120, 3, -62, '#d8d4c8'); for (const [x, z] of FS_STAGE5.areas[1].gates) circ(x, z, 1.4, '#ff9a3a'); circ(0, -100, 1.6, '#9affd8'); circ(0, -152, 22, '#d8d4c8'); circ(0, -152, 1.8, '#ff4a8a'); });

const p2Tab = (key, ground, path, ring, mark) => stageTab(key, BOUNDS_P2, (c, rect, circ) => { rect(-60, -186, 60, 62, ground); rect(-3, -122, 3, 60, path); rect(-60, -120, -16, -62, '#00000055'); rect(16, -120, 60, -62, '#00000055'); circ(0, -152, 22, ring); mark && mark(rect, circ); circ(0, -152, 1.8, '#ffffff'); });
TABS.stage6 = p2Tab('stage6', '#6a5a3a', '#8a7458', '#8a7a5a', (rect, circ) => FS_STAGE6.areas[1].steles.forEach(([x, z]) => rect(x - 1.2, z - 0.8, x + 1.2, z + 0.8, '#ffb03a')));
TABS.stage7 = p2Tab('stage7', '#2a2630', '#4a4250', '#3a3444', (rect, circ) => { FS_STAGE7.areas[1].steles.forEach(([x, z]) => circ(x, z, 1.2, '#b06aff')); FS_STAGE7.boss.eyes.forEach(([x, z]) => circ(x, z, 1.2, '#b06aff')); });
TABS.stage8 = p2Tab('stage8', '#c8a868', '#9a8058', '#a88a5a', (rect, circ) => { rect(-60, -10, -20, 60, '#9a7a3a'); rect(20, -10, 60, 60, '#9a7a3a'); FS_STAGE8.areas[2].steles.forEach(([x, z]) => circ(x, z, 1.1, '#ffe04a')); });
TABS.stage9 = p2Tab('stage9', '#3a2a2a', '#5a4444', '#4a3a3a', (rect, circ) => { FS_STAGE9.areas[2].steles.forEach(([x, z]) => circ(x, z, 1.2, '#b06aff')); FS_STAGE9.boss.spots.forEach(([x, z], i) => circ(x, z, 1.6, ['#ff4a4a', '#ffa03a', '#4aa0ff', '#c86aff'][i])); circ(0, -38, 1.6, '#7affc8'); });
TABS.stage10 = p2Tab('stage10', '#e8eef8', '#f0ece0', '#f0ece0', (rect, circ) => { rect(-15, 44.5, -5, 47.5, '#b03a2a'); rect(5, 44.5, 15, 47.5, '#b03a2a'); circ(0, -98, 1.6, '#ffe08a'); });

// ---- 角色動作 ----
const ANIM_MODELS = ['yangjian_h', 'yangjian_d', 'daji_h', 'daji_d', 'nezha_h', 'nezha_d', 'leizhenzi_h', 'leizhenzi_d', 'aobing_h', 'aobing_d', 'huangtianhua_h', 'huangtianhua_d'];
let animModel = 'yangjian_h';
TABS.anim = {
  render(m) {
    const canvas = h('canvas', { class: 'view' }); const P = makePreview(canvas); P.look = 0.95; P.dist = 4.2;
    const body = h('div'); const sel = h('select', { onchange: (e) => { animModel = e.target.value; rerender(); } }, ANIM_MODELS.map((id) => h('option', { value: id, selected: id === animModel }, MODELS[id].name)));
    const info = h('p', { class: 'desc' }, '模型載入中…');
    m.append(h('div', { class: 'two' }, h('div', {}, h('div', { class: 'row' }, '模型', sel), info, body), h('div', { class: 'sticky' }, canvas, h('p', { class: 'desc' }, '拖曳旋轉、滾輪縮放。'))));
    loadModel(animModel).then((asset) => {
      if (!pv || pv !== P) return;
      const view = new GlbView(animModel, asset, { height: 1.8, weapon: animModel.startsWith('yangjian') ? 'spear' : animModel.startsWith('leizhenzi') ? 'staff' : false }); P.scene.add(view.root);
      const clips = Object.keys(asset.clips); let playing = 'idle', fake = { t: 0 };
      if (!clips.length) info.textContent = '這個模型沒有動畫片段 → 遊戲中使用程序化骨骼動作（下面可預覽）。若之後有附動畫的版本，換掉模型檔即可在這裡設定。';
      else info.textContent = `模型內動畫片段：${clips.join('、')}。「（預設）」＝沿用預設對照。`;
      const play = (act) => { playing = act; fake.t = 0; if (clips.length) view.playAct(act, { key: 'pv' + Math.random(), loop: true }); };
      P.upd.push((dt) => { if (clips.length) view.update(dt); else { fake.t += dt; const st = { idle: 'idle', walk: 'move', run: 'move', attack: 'attack', skill: 'skill', spin: 'skill', dash: 'skill', dodge: 'dodge', hurt: 'hurt', jump: 'move', death: 'idle', transform: 'skill' }[playing] || 'idle'; if (fake.t > 0.9) fake.t = 0; view.animate({ state: st, t: fake.t, speedNow: playing === 'run' ? 7.6 : 4, grounded: playing !== 'jump', comboIdx: 0, combo: FS_COMBO, actionId: 1, skill: playing === 'spin' ? { multiHit: 3, hitStart: 0.1, hitEnd: 0.6 } : playing === 'dash' ? { dash: 7 } : { castAt: 0.3 } }, dt); } });
      const ACT_L = { idle: '待機', walk: '走路', run: '奔跑', jump: '跳躍', attack: '普攻', skill: '技能', spin: '迴旋技能', dash: '突進技能', dodge: '閃避', hurt: '受擊', death: '死亡', transform: '變身' };
      const D = draft.anim; D[animModel] = D[animModel] || {};
      const rows = Object.keys(D.default).map((act) => {
        const ov = D[animModel][act] || {}, base = D.default[act];
        const setOv = (patch) => { const o = { ...(D[animModel][act] || {}), ...patch }; for (const kk of Object.keys(o)) if (o[kk] === '' || o[kk] == null) delete o[kk]; if (Object.keys(o).length) D[animModel][act] = o; else delete D[animModel][act]; edited('anim'); play(act); };
        return h('tr', {}, h('td', {}, ACT_L[act] || act), h('td', {}, clips.length ? h('select', { onchange: (e) => setOv({ clip: e.target.value || null }) }, h('option', { value: '' }, `（預設：${base.clip}）`), clips.map((c) => h('option', { value: c, selected: ov.clip === c }, c))) : h('span', { class: 'chip' }, '程序化')),
          h('td', {}, h('input', { type: 'number', step: '0.05', value: ov.speed ?? base.speed, style: 'width:80px', onchange: (e) => { const n = parseFloat(e.target.value); setOv({ speed: Number.isFinite(n) && n !== base.speed ? n : null }); } })),
          h('td', {}, h('button', { onclick: () => play(act) }, '▶ 預覽')));
      });
      body.append(h('table', {}, h('tr', {}, h('th', {}, '遊戲動作'), h('th', {}, '動畫片段'), h('th', {}, '播放速度'), h('th')), rows));
      body.append(h('fieldset', {}, h('legend', {}, '全部模型的預設對照'), h('p', { class: 'desc' }, '以下套用到所有模型（個別模型沒設定的動作用這裡）。'), form('anim', D.default, ['default'], 'default')));
      play('idle');
    }, () => { info.textContent = '模型載入失敗（請用 npm run dev 或建置後的網址開啟）。'; });
  },
};

// ---- 技能特效 ----
TABS.fx = {
  render(m) {
    const canvas = h('canvas', { class: 'view' }); const P = makePreview(canvas); P.dist = 11; P.look = 0.5; P.spin = false; P.yaw = 0.9;
    const fx = new CombatFx(P.scene, P.cam); P.upd.push((dt) => fx.update(dt));
    const dummy = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.8, 12).translate(0, 0.9, 0), new THREE.MeshLambertMaterial({ color: 0xe9e9ef })); P.scene.add(dummy);
    const O = { x: 0, y: 0, z: 0 }, F = FS_FX, S = (id) => F.souls[id];
    const moving = (color, scale, torus) => { const m2 = new THREE.Mesh(torus ? new THREE.TorusGeometry(1.3 * scale, 0.12, 6, 24, Math.PI) : new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); m2.position.set(0, 1.1, 1); if (torus) m2.rotation.z = Math.PI / 2; P.scene.add(m2); let t = 0; const f = (dt) => { t += dt; m2.position.z += dt * 12; if (t > 0.9) { P.scene.remove(m2); P.upd.splice(P.upd.indexOf(f), 1); } }; P.upd.push(f); };
    const B = [
      ['普攻刀光', () => fx.slash(O, 0, 2.6, 150, hex(F.human.slash))], ['重擊刀光', () => fx.slash(O, 0, 3.6, 70, hex(F.human.heavy))], ['技能刀光', () => fx.slash(O, 0, 3.4, 80, hex(F.human.skill))],
      ['迴旋斬', () => [0, 1, 2].forEach((k) => setTimeout(() => fx.slash(O, k * 2.1, 3.4, 360, hex(F.human.spin)), k * 150))], ['氣勁波', () => moving(hex(F.human.wave), F.human.waveScale, true)],
      ['神化光柱（變身）', () => fx.pillar(O, hex(F.human.transformPillar))], ['命中火花', () => fx.spark(O, hex(F.common.sparkNormal), F.common.sparkCount)], ['暴擊火花', () => fx.spark(O, hex(F.common.sparkCrit), Math.round(F.common.sparkCount * 1.7))],
      ['妖獸火球', () => moving(hex(F.common.enemyOrb), 1, false)],
    ];
    for (const id of ['yangjian', 'daji']) {
      const n = id === 'yangjian' ? '楊戩' : '妲己';
      B.push([`${n}神化刀光`, () => fx.slash(O, 0, 4.6, 170, hex(S(id).slash), 2.2)], [`${n}標記`, () => { fx.cone(O, 0, 9, 70, hex(S(id).mark)); fx.beam(new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(1, 1.2, 7), hex(S(id).mark)); }],
        [`${n}大招光刃`, () => { fx.slash(O, 0, 10, 200, hex(S(id).nova1), 1.2, 0.35); fx.slash(O, 0, 7, 200, hex(S(id).nova2), 1.6, 0.3); fx.shock(O, 10, hex(S(id).nova1)); }],
        [`${n}神化爆發`, () => { fx.shock(O, 7, hex(S(id).burst)); fx.pillar(O, hex(S(id).pillar)); }]);
    }
    B.push(['Boss 預警＋九尾旋風', () => { const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 6, 48), new THREE.MeshBasicMaterial({ color: hex(F.boss.warn), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; P.scene.add(ring); setTimeout(() => { P.scene.remove(ring); fx.shock(O, 6, hex(F.boss.main)); fx.slash(O, 0, 6, 360, hex(F.boss.main), 1, 0.3); }, 900); }],
      ['Boss 狐爪', () => fx.slash(O, 0, 4.1, 130, hex(F.boss.main), 1.4)], ['Boss 二階段光柱', () => fx.pillar(O, hex(F.boss.phase2))]);
    const btns = h('div', { class: 'row' }, B.map(([n, f]) => h('button', { onclick: f }, n)));
    m.append(h('div', { class: 'two' }, h('div', {}, form('fx', draft.fx)), h('div', { class: 'sticky' }, canvas, btns, h('p', { class: 'desc' }, '改顏色後直接按按鈕預覽；拖曳旋轉、滾輪縮放。命中停頓、鏡頭震動請到遊戲裡測。'))));
  },
};

// ---- 背景音樂 ----
const SCENE_L = { menu: '選角畫面', sandbox: '練習場', stage1: '第一關（整關一首）', stage2: '第二關（整關一首）', stage3: '第三關（整關一首）', stage4: '第四關（整關一首）', stage5: '第五關（整關一首）', stage6: '第六關（整關一首）', stage7: '第七關（整關一首）', stage8: '第八關（整關一首）', stage9: '第九關（整關一首）', stage10: '第十關（整關一首）' };
TABS.bgm = {
  render(m) {
    const D = draft.bgm; const box = h('div');
    const stop = () => Bgm.stop();
    const preview = (track, vol) => { Bgm.unlock(); Bgm.scene = null; Bgm.start(track, vol ?? 0.7); };
    m.append(h('div', { class: 'row' }, h('button', { onclick: stop }, '■ 停止試聽')));
    const top = h('fieldset', {}, h('legend', {}, '整體'), h('div', { class: 'grid' }, field('bgm', ['enabled'], D.enabled, DEFAULTS.bgm.enabled), field('bgm', ['master'], D.master, DEFAULTS.bgm.master), field('bgm', ['fade'], D.fade, DEFAULTS.bgm.fade)));
    top.querySelectorAll('span')[0].textContent = '開啟背景音樂'; top.querySelectorAll('span')[1].textContent = '總音量（0～1）'; top.querySelectorAll('span')[2].textContent = '切換淡入淡出（秒）';
    m.append(top, box);
    listMusic().then((customs) => {
      const opts = (v) => [h('option', { value: 'none', selected: v === 'none' }, '（無）'), ...Object.entries(D.tracks).map(([id, t]) => h('option', { value: id, selected: v === id }, `內建：${t.name}`)), ...customs.map((c) => h('option', { value: 'custom:' + c.id, selected: v === 'custom:' + c.id }, `上傳：${c.name}`))];
      const sc = h('fieldset', {}, h('legend', {}, '各場景音樂'), h('table', {}, h('tr', {}, h('th', {}, '場景'), h('th', {}, '曲目'), h('th', {}, '音量'), h('th')), Object.entries(D.scenes).map(([s, S]) => h('tr', {},
        h('td', {}, SCENE_L[s] || s), h('td', {}, h('select', { onchange: (e) => { S.track = e.target.value; edited('bgm'); } }, opts(S.track))),
        h('td', {}, h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: S.volume, oninput: (e) => { S.volume = parseFloat(e.target.value); edited('bgm'); } })),
        h('td', {}, h('button', { onclick: () => preview(S.track, S.volume) }, '▶ 試聽'))))));
      const up = h('input', { type: 'file', accept: 'audio/*', onchange: async (e) => { for (const f of e.target.files) await putMusic(f); rerender(); } });
      const cu = h('fieldset', {}, h('legend', {}, '上傳自己的音樂（mp3／ogg／wav，存在這台電腦的瀏覽器）'), up,
        customs.length ? h('table', {}, customs.map((c) => h('tr', {}, h('td', {}, c.name), h('td', {}, (c.size / 1e6).toFixed(1) + ' MB'), h('td', {}, h('button', { onclick: () => preview('custom:' + c.id, 0.8) }, '▶ 試聽')), h('td', {}, h('button', { class: 'warn', onclick: async () => { await deleteMusic(c.id); for (const S of Object.values(D.scenes)) if (S.track === 'custom:' + c.id) S.track = 'none'; edited('bgm'); rerender(); } }, '刪除'))))) : h('p', { class: 'desc' }, '尚未上傳。注意：上傳的音樂只存在目前這個瀏覽器（換手機或清除瀏覽資料就要重新上傳）。'));
      const tr = h('fieldset', {}, h('legend', {}, '內建合成曲參數'), h('p', { class: 'desc' }, 'bpm 速度、root 主音（MIDI 音高，60＝中央 C）、minor 小調、density 旋律密度、drums 鼓量、zheng 古箏、flute 笛、pad 氛圍墊音、bass 低音、seed 換一組旋律。'),
        Object.entries(D.tracks).map(([id, t]) => { const f = form('bgm', t, ['tracks', id], id); f.querySelector('legend').textContent = t.name; f.append(h('button', { onclick: () => preview(id, 0.8) }, '▶ 試聽')); return f; }));
      box.append(sc, cu, tr);
    });
  },
};

// ---- 頂端按鈕 ----
$('bSave').onclick = save;
$('bRevert').onclick = () => { draft = clone(savedState); applyDraft(); status(); rerender(); };
$('bResetTab').onclick = () => { if (!confirm(`把「${SECTIONS[tab].label}」恢復成預設值？（按儲存後生效）`)) return; draft[tab] = clone(DEFAULTS[tab]); edited(tab); rerender(); };
$('bResetAll').onclick = () => { if (!confirm('全部恢復預設值？（按儲存後生效）')) return; for (const k of Object.keys(SECTIONS)) draft[k] = clone(DEFAULTS[k]); applyDraft(); status(); rerender(); };
$('bExport').onclick = () => { const sections = {}; for (const k of Object.keys(SECTIONS)) if (!eq(draft[k], DEFAULTS[k])) sections[k] = draft[k]; const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ game: 'fengshen', sections }, null, 2)], { type: 'application/json' })), download: `fengshen_gm_${new Date().toISOString().slice(0, 10)}.json` }); a.click(); };
$('bImport').onclick = () => $('fImport').click();
$('fImport').onchange = async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.sections) throw new Error('格式不符'); applyAdmin({ sections: j.sections }); for (const k of Object.keys(SECTIONS)) draft[k] = current(k); status(); rerender(); alert('已匯入（按「儲存並套用」生效）'); } catch (err) { alert('匯入失敗：' + err.message); } e.target.value = ''; };
addEventListener('beforeunload', (e) => { if (Object.keys(SECTIONS).some((k) => !eq(draft[k], savedState[k]))) { e.preventDefault(); e.returnValue = ''; } });
buildNav(); rerender();
window.__gm = { get draft() { return draft; }, save, get tab() { return tab; }, setTab: (k) => { tab = k; buildNav(); rerender(); }, edited, DEFAULTS }; // 自動測試用
