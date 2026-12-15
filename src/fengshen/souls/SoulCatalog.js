// 神魂資料（資料驅動；主程式不寫死角色名稱）。欄位依規格書第 3 節。
// 楊戩、妲己：可玩神魂（角色選擇畫面）；哪吒、雷震子：只有資料與占位，尚未實作（available: false）
// models：GLB 模型（使用者提供，public/models/）；載入失敗時退回自製程序化模型
export const SOULS = {
  yangjian: {
    id: 'yangjian', displayName: '楊戩', title: '清源妙道真君', rarity: 'SSR', version: 1, available: true,
    lore: '額生天眼、手持三尖兩刃刀的司法天神。機械化詮釋：白金藍機械神將，背展機械光翼。',
    unlockRequirements: { shards: 0 },               // P4 測試：預設已解鎖；碎片收集見後續階段
    modelHumanRef: 'proc:hero', modelTransformed: 'proc:divine-yangjian',   // 備用：自製程序化模型（entities/Hero.js、DivineModel.js）
    models: { human: 'yangjian_h', divine: 'yangjian_d', weapon: 'wpn_yangjian', pet: 'xiaotian' }, // 人形、神化都拿三尖兩刃刀；嘯天犬隨行
    formNames: ['楊戩・人形', '神化楊戩'], color: '#8fd0ff',
    transformed: { height: 1.8, radius: 0.55 },   // 神化後與人形同比例（1:1）
    animationSet: 'procedural',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.3, defAdd: 0, dr: 0.2, speedMul: 1.25, hpMul: 1.5 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '眼',
    // 神化普攻（三段，範圍與倍率較大）
    combo: [
      { name: '神將・橫掃', dur: 0.4, hitStart: 0.1, hitEnd: 0.22, range: 4.6, arcDeg: 170, mul: 1.1, lunge: 1.2, knock: 4, stun: 0.35, buffer: 0.18 },
      { name: '神將・迴斬', dur: 0.42, hitStart: 0.1, hitEnd: 0.24, range: 4.8, arcDeg: 180, mul: 1.25, lunge: 1.2, knock: 4.5, stun: 0.4, buffer: 0.18 },
      { name: '神將・天罡刺', dur: 0.6, hitStart: 0.18, hitEnd: 0.32, range: 6.5, arcDeg: 60, mul: 2.2, lunge: 3, knock: 9, stun: 0.7, heavy: true },
    ],
    // 技能樹：unlockLevel 由神魂等級決定（等級系統於 P5；P4 測試先給 Lv3）
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '天眼標記', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 18, arcDeg: 70, time: 8, mul: 1.3 } },
      { id: 'liekong', key: 'Digit2', name: '裂空突刺', unlockLevel: 1, cd: 6, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 3.2, arcDeg: 90, mul: 3.2, dash: 14, knock: 8, stun: 0.8, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '神光斬', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.4, mul: 4.5, knock: 10, stun: 1.0, heavy: true, nova: { range: 10, arcDeg: 200 } },
    ],
  },
  daji: {
    id: 'daji', displayName: '妲己', title: '九尾天狐', rarity: 'SSR', version: 1, available: true,
    lore: '傾國傾城的狐妖。凡身是紅白仙裙的女子，神化後現出九尾天狐真身，以狐火與魅影作戰。',
    unlockRequirements: { shards: 0 },
    models: { human: 'daji_h', divine: 'daji_d', weapon: 'wpn_daji' }, // 九尾狐靈扇
    formNames: ['妲己・人形', '神化妲己'], color: '#ff9ac0',
    transformed: { height: 1.8, radius: 0.55 },
    animationSet: 'glb',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.3, defAdd: 0, dr: 0.2, speedMul: 1.3, hpMul: 1.5 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '狐',
    humanSkillNames: ['狐步突襲', '旋舞斬', '狐火波'],
    combo: [
      { name: '天狐・爪擊', dur: 0.38, hitStart: 0.1, hitEnd: 0.22, range: 4.4, arcDeg: 170, mul: 1.1, lunge: 1.4, knock: 4, stun: 0.35, buffer: 0.18 },
      { name: '天狐・尾掃', dur: 0.42, hitStart: 0.1, hitEnd: 0.26, range: 5.0, arcDeg: 220, mul: 1.2, lunge: 1.0, knock: 4.5, stun: 0.4, buffer: 0.18 },
      { name: '天狐・魅殺', dur: 0.6, hitStart: 0.18, hitEnd: 0.32, range: 6.2, arcDeg: 70, mul: 2.2, lunge: 3.2, knock: 9, stun: 0.7, heavy: true },
    ],
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '狐火印記', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 18, arcDeg: 80, time: 8, mul: 1.3 } },
      { id: 'liekong', key: 'Digit2', name: '魅影突襲', unlockLevel: 1, cd: 6, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 3.2, arcDeg: 100, mul: 3.2, dash: 14, knock: 8, stun: 0.8, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '九尾天狐斬', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.4, mul: 4.5, knock: 10, stun: 1.0, heavy: true, nova: { range: 10, arcDeg: 240 } },
    ],
  },
  nezha: {
    id: 'nezha', displayName: '哪吒', title: '三壇海會大神', rarity: 'SSR', version: 1, available: true,
    lore: '腳踏風火輪的少年神將，火尖槍與乾坤圈、混天綾，速度與連擊見長。',
    unlockRequirements: { shards: 0 },
    models: { human: 'nezha_h', divine: 'nezha_d', weapon: false, weaponDivine: 'wpn_nezha' }, // 人形用模型自帶的小槍；神化拿火尖槍
    formNames: ['哪吒・人形', '神化哪吒'], color: '#ff8a3a',
    transformed: { height: 1.8, radius: 0.55 },
    animationSet: 'glb',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.3, defAdd: 0, dr: 0.2, speedMul: 1.3, hpMul: 1.5 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '火',
    humanSkillNames: ['風火輪衝', '混天綾旋', '乾坤圈'],
    // 哪吒專屬：凡身 1 技踩風火輪衝刺、3 技射出乾坤圈（飛出、追敵、迴旋飛回）
    humanSkillMods: [{ wheels: true, dash: 10, range: 2.8, mul: 2.4 }, null, { projectile: null, castAt: 0.2, mul: 2.6, ring: { speed: 22, range: 15, radius: 1.0, home: 14 } }],
    fireWheels: true,
    combo: [
      { name: '火尖槍・刺', dur: 0.38, hitStart: 0.1, hitEnd: 0.22, range: 4.4, arcDeg: 170, mul: 1.1, lunge: 1.4, knock: 4, stun: 0.35, buffer: 0.18 },
      { name: '混天綾・捲', dur: 0.42, hitStart: 0.1, hitEnd: 0.26, range: 5.0, arcDeg: 220, mul: 1.2, lunge: 1.0, knock: 4.5, stun: 0.4, buffer: 0.18 },
      { name: '風火輪・踏', dur: 0.6, hitStart: 0.18, hitEnd: 0.32, range: 6.2, arcDeg: 70, mul: 2.2, lunge: 3.2, knock: 9, stun: 0.7, heavy: true },
    ],
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '乾坤圈鎖定', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 18, arcDeg: 80, time: 8, mul: 1.3 }, mul: 1.6, ring: { speed: 24, range: 18, radius: 1.1, home: 18, max: 3 } },
      { id: 'liekong', key: 'Digit2', name: '風火輪突進', unlockLevel: 1, cd: 6, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 3.2, arcDeg: 100, mul: 3.2, dash: 18, wheels: true, fireTrail: true, knock: 8, stun: 0.8, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '三昧真火', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.4, mul: 4.5, knock: 10, stun: 1.0, heavy: true, nova: { range: 10, arcDeg: 240 } },
    ],
  },
  leizhenzi: {
    id: 'leizhenzi', displayName: '雷震子', title: '雷部天將', rarity: 'SR', version: 1, available: true,
    lore: '食仙杏生雷翼的雷部天將，黃金棍與雷霆之力，重擊與範圍雷擊。',
    unlockRequirements: { shards: 0 },
    models: { human: 'leizhenzi_h', divine: 'leizhenzi_d', weapon: 'staff', weaponDivine: 'wpn_leizhenzi' }, // 人形用原本的黃金棍；神化拿雷神棍
    formNames: ['雷震子・人形', '神化雷震子'], color: '#ffe45a',
    transformed: { height: 1.8, radius: 0.55 },
    animationSet: 'glb',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.3, defAdd: 0, dr: 0.2, speedMul: 1.3, hpMul: 1.5 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '雷',
    humanSkillNames: ['雷擊突刺', '風雷旋', '雷光波'],
    combo: [
      { name: '黃金棍・劈', dur: 0.38, hitStart: 0.1, hitEnd: 0.22, range: 4.4, arcDeg: 170, mul: 1.1, lunge: 1.4, knock: 4, stun: 0.35, buffer: 0.18 },
      { name: '黃金棍・掃', dur: 0.42, hitStart: 0.1, hitEnd: 0.26, range: 5.0, arcDeg: 220, mul: 1.2, lunge: 1.0, knock: 4.5, stun: 0.4, buffer: 0.18 },
      { name: '雷翼・砸', dur: 0.6, hitStart: 0.18, hitEnd: 0.32, range: 6.2, arcDeg: 70, mul: 2.2, lunge: 3.2, knock: 9, stun: 0.7, heavy: true },
    ],
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '雷霆印', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 18, arcDeg: 80, time: 8, mul: 1.3 } },
      { id: 'liekong', key: 'Digit2', name: '雷翼突襲', unlockLevel: 1, cd: 6, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 3.2, arcDeg: 100, mul: 3.2, dash: 14, knock: 8, stun: 0.8, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '萬雷天罰', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.4, mul: 4.5, knock: 10, stun: 1.0, heavy: true, nova: { range: 10, arcDeg: 240 } },
    ],
  },
  aobing: {
    id: 'aobing', displayName: '敖丙', title: '東海三太子', rarity: 'SR', version: 1, available: true,
    lore: '東海龍王三太子，龍族靈珠轉世。操控寒冰與海水，冰龍突進與大範圍冰封。',
    unlockRequirements: { shards: 0 },
    models: { human: 'aobing_h', divine: 'aobing_d', weapon: 'wpn_aobing', weaponDivine: false }, // 冰龍戟（神化是龍形，不拿武器）
    formNames: ['敖丙・人形', '神化敖丙'], color: '#7ad8ff',
    transformed: { height: 1.8, radius: 0.55 },
    animationSet: 'glb',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.3, defAdd: 0, dr: 0.2, speedMul: 1.3, hpMul: 1.5 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '冰',
    humanSkillNames: ['冰龍突進', '冰晶旋', '寒冰波'],
    combo: [
      { name: '冰錘・擊', dur: 0.38, hitStart: 0.1, hitEnd: 0.22, range: 4.4, arcDeg: 170, mul: 1.1, lunge: 1.4, knock: 4, stun: 0.35, buffer: 0.18 },
      { name: '冰錘・掃', dur: 0.42, hitStart: 0.1, hitEnd: 0.26, range: 5.0, arcDeg: 220, mul: 1.2, lunge: 1.0, knock: 4.5, stun: 0.4, buffer: 0.18 },
      { name: '龍尾・砸', dur: 0.6, hitStart: 0.18, hitEnd: 0.32, range: 6.2, arcDeg: 70, mul: 2.2, lunge: 3.2, knock: 9, stun: 0.7, heavy: true },
    ],
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '龍鱗印記', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 18, arcDeg: 80, time: 8, mul: 1.3 } },
      { id: 'liekong', key: 'Digit2', name: '冰龍突襲', unlockLevel: 1, cd: 6, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 3.2, arcDeg: 100, mul: 3.2, dash: 15, knock: 8, stun: 0.8, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '萬龍冰封', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.4, mul: 4.5, knock: 10, stun: 1.0, heavy: true, nova: { range: 10, arcDeg: 240 } },
    ],
  },
  huangtianhua: {
    id: 'huangtianhua', displayName: '黃天化', title: '三山正神炳靈公', rarity: 'SR', version: 1, available: true,
    lore: '武成王黃飛虎長子，青峰山紫陽洞清虛道德真君門下。手持八角玉銅錘、身披龍鱗甲，錘落如山崩。',
    unlockRequirements: { shards: 0 },
    models: { human: 'huangtianhua_h', divine: 'huangtianhua_d', weapon: 'hammer', weaponDivine: 'wpn_huangtianhua' }, // 人形用原本的錘；神化拿玉金錘
    formNames: ['黃天化・人形', '神化黃天化'], color: '#7ab88a',
    transformed: { height: 1.8, radius: 0.55 },
    animationSet: 'glb',
    transform: { power: 100, startDur: 1.1, duration: 60, endDur: 0.6, cooldown: 18, atkMul: 1.4, defAdd: 0, dr: 0.25, speedMul: 1.2, hpMul: 1.6 },
    statsModifiers: { atk: 0, def: 0 },
    effectsBudget: { particles: 60, trails: 3 },
    audioRefs: { start: 'transform', skill: 'skill' },
    uiIcon: '錘',
    humanSkillNames: ['崩山衝', '旋錘', '震地波'],
    combo: [
      { name: '玉錘・砸', dur: 0.44, hitStart: 0.14, hitEnd: 0.26, range: 4.4, arcDeg: 140, mul: 1.25, lunge: 1.2, knock: 5, stun: 0.45, buffer: 0.18 },
      { name: '玉錘・橫掃', dur: 0.48, hitStart: 0.14, hitEnd: 0.3, range: 5.0, arcDeg: 230, mul: 1.3, lunge: 0.8, knock: 6, stun: 0.5, buffer: 0.18 },
      { name: '玉錘・崩山', dur: 0.7, hitStart: 0.26, hitEnd: 0.38, range: 6.0, arcDeg: 360, mul: 2.6, lunge: 2.0, knock: 11, stun: 0.9, heavy: true },
    ],
    skillTree: [
      { id: 'tianyan', key: 'Digit1', name: '龍鱗護甲', unlockLevel: 1, cd: 9, dur: 0.6, castAt: 0.25, mark: { range: 16, arcDeg: 120, time: 8, mul: 1.35 } },
      { id: 'liekong', key: 'Digit2', name: '鑽心錘', unlockLevel: 1, cd: 6, dur: 0.6, hitStart: 0.1, hitEnd: 0.42, range: 3.6, arcDeg: 120, mul: 3.6, dash: 12, knock: 10, stun: 1.0, heavy: true },
      { id: 'shenguang', key: 'Digit3', name: '八角震天', unlockLevel: 3, cd: 11, dur: 0.9, castAt: 0.42, mul: 5.0, knock: 12, stun: 1.2, heavy: true, nova: { range: 9, arcDeg: 360 } },
    ],
  },
};
export const PLAYABLE = ['yangjian', 'nezha', 'leizhenzi', 'aobing', 'huangtianhua', 'daji']; // 依劇情加入順序
// 角色解鎖：開始只有楊戩，其他角色依劇情在通過某一關後加入（unlockStage＝通過第幾關）。FS_TEST.unlockAll＝測試用全部顯示（GM 編輯器「測試開關」可關）
// 依劇情每關加入一名：一 哪吒（第二關陳塘關城牆躍下同行）→ 二 雷震子（第三關燕山同行）→ 三 敖丙（第四關起贖罪同行）→ 四 黃天化（青峰山下山，赴軒轅墳助陣）→ 五 妲己（朝歌九尾伏誅、本心歸來）
SOULS.nezha.joinLine = '陳塘關的哪吒聽聞東海作亂，踏著風火輪前來同行。'; SOULS.aobing.joinLine = '敖丙看清了龍宮被妖氣蠱惑的真相，決定以龍族三太子之名贖罪。'; SOULS.leizhenzi.joinLine = '燕山雷聲大作，雷部天將雷震子展開雷翼飛來相助。'; SOULS.huangtianhua.joinLine = '青峰山的黃天化感應到軒轅墳妖氣散盡，攜八角玉銅錘下山助陣。'; SOULS.daji.joinLine = '九尾伏誅，被妖狐佔據的妲己本心歸來，願以狐火贖罪。';
SOULS.nezha.unlockStage = 1; SOULS.leizhenzi.unlockStage = 2; SOULS.aobing.unlockStage = 3; SOULS.huangtianhua.unlockStage = 4; SOULS.daji.unlockStage = 5;
export const DEFAULT_LOADOUT = ['yangjian', null, null]; // 3 個配置槽（P4 後續做配置介面）
