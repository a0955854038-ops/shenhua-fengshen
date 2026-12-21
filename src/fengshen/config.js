// 《神話封神》數值表（P3 初始值，非最終平衡）。所有戰鬥行為由這裡的資料驅動。
// 注意：不可 import《機甲前線》的 core/config.js（那邊會套用 mechfront.admin 覆寫）。

export const FS_PLAYER = {
  hp: 150, atk: 30, def: 5, crit: 0.1, critMul: 1.5,
  walk: 4.6, run: 7.6, runAfter: 0.9,      // 持續移動 0.9 秒後自動奔跑（手機搖桿推到底立即奔跑）
  turn: 12, radius: 0.5, height: 1.8,
  jumpV: 8.5, gravity: 24,
  dodge: { dist: 5.2, dur: 0.34, iframes: 0.3, cd: 0.55 },
  block: { reduce: 0.75, arcDeg: 140, moveMul: 0.4 },  // 正面 140° 內減傷 75%
  hurtStun: 0.28, respawn: 3,
};

// 三段普攻：攻擊窗（hitStart～hitEnd 秒）內以扇形掃掠判定命中，不靠動畫
export const FS_COMBO = [
  { name: '一段・橫掃', dur: 0.42, hitStart: 0.12, hitEnd: 0.24, range: 2.6, arcDeg: 150, mul: 1.0, lunge: 0.8, knock: 2.0, stun: 0.25, buffer: 0.18 },
  { name: '二段・回斬', dur: 0.44, hitStart: 0.12, hitEnd: 0.26, range: 2.7, arcDeg: 160, mul: 1.15, lunge: 0.9, knock: 2.2, stun: 0.3, buffer: 0.2 },
  { name: '三段・突刺', dur: 0.62, hitStart: 0.2, hitEnd: 0.34, range: 3.6, arcDeg: 70, mul: 1.8, lunge: 2.0, knock: 6.0, stun: 0.55, heavy: true },
];

// 人形三個主動技能（神化技能在 P4 由神魂資料提供）
export const FS_SKILLS = [
  { id: 'thrust', key: 'Digit1', name: '裂步突刺', cd: 5, dur: 0.45, hitStart: 0.08, hitEnd: 0.3, range: 2.4, arcDeg: 80, mul: 2.2, dash: 7, knock: 5, stun: 0.5, heavy: true },
  { id: 'spin', key: 'Digit2', name: '迴旋斬', cd: 8, dur: 0.7, hitStart: 0.1, hitEnd: 0.55, range: 3.4, arcDeg: 360, mul: 0.9, multiHit: 3, knock: 3, stun: 0.35 },
  { id: 'wave', key: 'Digit3', name: '氣勁波', cd: 10, dur: 0.5, castAt: 0.18, mul: 2.6, projectile: { speed: 18, range: 22, radius: 1.3, pierce: true }, knock: 4, stun: 0.45 },
];

// 敵人（3 種）：巡邏 → 發現追擊 → 前搖（預警圈）→ 攻擊 → 收招；受擊硬直；離家太遠返回並回血
export const FS_ENEMIES = {
  imp:   { name: '山魈小妖', hp: 70, atk: 9, def: 2, speed: 3.8, radius: 0.55, height: 1.3, range: 1.7, windup: 0.4, recover: 0.6, cd: 1.0, aggro: 13, leash: 26, poise: 0, reward: 1, color: 0x6aa84f },
  brute: { name: '石甲妖', hp: 260, atk: 24, def: 9, speed: 2.3, radius: 1.15, height: 2.6, range: 2.8, windup: 0.95, recover: 1.0, cd: 2.2, aggro: 12, leash: 22, poise: 1, aoe: 2.8, reward: 3, color: 0x8a7f72 },
  impElite:  { name: '山魈頭目', base: 'imp', scale: 1.45, hp: 240, atk: 16, def: 5, speed: 4.1, radius: 0.8, height: 1.9, range: 2.2, windup: 0.45, recover: 0.55, cd: 0.9, aggro: 16, leash: 30, poise: 1, reward: 3, color: 0xc0503a },
  wispElite: { name: '幽冥鬼王', base: 'wisp', scale: 1.5, hp: 170, atk: 15, def: 2, speed: 3.2, radius: 0.75, height: 2.4, range: 15, keep: 9, windup: 0.5, recover: 0.45, cd: 1.3, aggro: 18, leash: 32, poise: 1, fly: 1.8, orb: { speed: 11, radius: 0.6, life: 2.6 }, reward: 3, color: 0xb06aff },
  // 第二關（東海）
  shrimp:      { name: '蝦兵', hp: 90, atk: 11, def: 3, speed: 4.0, radius: 0.55, height: 1.5, range: 2.2, windup: 0.42, recover: 0.55, cd: 1.0, aggro: 14, leash: 28, poise: 0, reward: 1, color: 0xe0603a },
  shrimpElite: { name: '蝦兵統領', base: 'shrimp', scale: 1.4, hp: 280, atk: 18, def: 6, speed: 4.2, radius: 0.8, height: 2.0, range: 2.8, windup: 0.45, recover: 0.5, cd: 0.9, aggro: 18, leash: 32, poise: 1, reward: 3, color: 0xa02a2a },
  crab:        { name: '蟹將', hp: 320, atk: 26, def: 11, speed: 2.2, radius: 1.3, height: 2.4, range: 3.0, windup: 1.0, recover: 1.0, cd: 2.2, aggro: 13, leash: 24, poise: 1, aoe: 3.0, reward: 3, color: 0xc8402a },
  jelly:       { name: '水母精', hp: 60, atk: 12, def: 0, speed: 3.0, radius: 0.55, height: 1.7, range: 13, keep: 8, windup: 0.55, recover: 0.5, cd: 1.7, aggro: 16, leash: 28, poise: 0, fly: 1.5, orb: { speed: 9.5, radius: 0.45, life: 2.5 }, reward: 1, color: 0x6ac8ff },
  jellyElite:  { name: '水母妖后', base: 'jelly', scale: 1.5, hp: 190, atk: 16, def: 2, speed: 3.2, radius: 0.8, height: 2.4, range: 15, keep: 9, windup: 0.5, recover: 0.45, cd: 1.2, aggro: 18, leash: 32, poise: 1, fly: 1.8, orb: { speed: 11.5, radius: 0.6, life: 2.6 }, reward: 3, color: 0xb070ff },
  // 第三關（燕山）
  wolf:        { name: '雷狼', hp: 85, atk: 12, def: 2, speed: 5.4, radius: 0.6, height: 1.2, range: 2.0, windup: 0.32, recover: 0.5, cd: 0.8, aggro: 16, leash: 32, poise: 0, reward: 1, color: 0x4a5a72 },
  wolfElite:   { name: '雷狼王', base: 'wolf', scale: 1.5, hp: 300, atk: 19, def: 5, speed: 5.6, radius: 0.9, height: 1.8, range: 2.6, windup: 0.35, recover: 0.45, cd: 0.8, aggro: 20, leash: 36, poise: 1, reward: 3, color: 0x2a3448 },
  thunderSpirit: { name: '雷靈', base: 'wisp', hp: 65, atk: 13, def: 0, speed: 3.2, radius: 0.5, height: 1.6, range: 13, keep: 8, windup: 0.5, recover: 0.5, cd: 1.6, aggro: 16, leash: 28, poise: 0, fly: 1.4, orb: { speed: 11, radius: 0.45, life: 2.4 }, reward: 1, color: 0xffe14a, accent: 0xfff6b0 },
  rockGolem:   { name: '雷岩傀', base: 'brute', hp: 340, atk: 27, def: 11, speed: 2.4, radius: 1.15, height: 2.6, range: 2.8, windup: 0.9, recover: 1.0, cd: 2.0, aggro: 12, leash: 24, poise: 1, aoe: 3.0, reward: 3, color: 0x5a6070, accent: 0x7ad8ff },
  // 第四關（軒轅墳）
  jiangshi:      { name: '殭屍', hp: 110, atk: 13, def: 4, speed: 3.0, radius: 0.55, height: 1.8, range: 1.9, windup: 0.5, recover: 0.6, cd: 1.1, aggro: 14, leash: 30, poise: 0, reward: 1, color: 0x2a3a5a },
  jiangshiElite: { name: '殭屍將軍', base: 'jiangshi', scale: 1.45, hp: 420, atk: 22, def: 9, speed: 3.4, radius: 0.85, height: 2.6, range: 2.6, windup: 0.55, recover: 0.6, cd: 1.0, aggro: 18, leash: 34, poise: 1, aoe: 2.4, reward: 4, color: 0x5a1a2a },
  skeleton:      { name: '骷髏兵', hp: 75, atk: 12, def: 2, speed: 4.3, radius: 0.5, height: 1.8, range: 2.0, windup: 0.36, recover: 0.5, cd: 0.9, aggro: 15, leash: 30, poise: 0, reward: 1, color: 0xd8d0b8 },
  skeletonElite: { name: '骷髏將', base: 'skeleton', scale: 1.4, hp: 280, atk: 19, def: 6, speed: 4.4, radius: 0.75, height: 2.5, range: 2.6, windup: 0.4, recover: 0.5, cd: 0.85, aggro: 18, leash: 34, poise: 1, reward: 3, color: 0x9a8a6a, accent: 0xff5a3a },
  ghost:         { name: '怨靈', base: 'wisp', hp: 70, atk: 13, def: 0, speed: 3.4, radius: 0.5, height: 1.6, range: 13, keep: 8, windup: 0.5, recover: 0.5, cd: 1.6, aggro: 16, leash: 30, poise: 0, fly: 1.4, orb: { speed: 10, radius: 0.45, life: 2.5 }, reward: 1, color: 0x7affc8, accent: 0xe8fff4 },
  ghostElite:    { name: '厲鬼', base: 'wisp', scale: 1.5, hp: 220, atk: 17, def: 2, speed: 3.4, radius: 0.75, height: 2.4, range: 15, keep: 9, windup: 0.45, recover: 0.45, cd: 1.15, aggro: 18, leash: 34, poise: 1, fly: 1.8, orb: { speed: 12, radius: 0.6, life: 2.6 }, reward: 3, color: 0xc84aff, accent: 0xffd0ff },
  stele:         { name: '鎮妖封印碑', hp: 900, atk: 0, def: 6, speed: 0, radius: 1.3, height: 5.2, range: 0, windup: 1, recover: 1, cd: 99, aggro: 0, leash: 0, poise: 1, static: true, reward: 0, color: 0x5a5650, accent: 0xff3a5a },
  // 第五關（朝歌）
  soldier:       { name: '商軍甲士', hp: 140, atk: 15, def: 8, speed: 3.8, radius: 0.6, height: 1.9, range: 2.6, windup: 0.45, recover: 0.6, cd: 1.1, aggro: 15, leash: 32, poise: 0, reward: 1, color: 0x8a6a3a },
  soldierElite:  { name: '商軍百夫長', base: 'soldier', scale: 1.35, hp: 460, atk: 23, def: 12, speed: 4.0, radius: 0.85, height: 2.6, range: 3.2, windup: 0.5, recover: 0.55, cd: 1.0, aggro: 18, leash: 36, poise: 1, reward: 4, color: 0xc8a040, accent: 0xffd34a },
  archer:        { name: '商軍弓手', hp: 80, atk: 13, def: 3, speed: 3.6, radius: 0.5, height: 1.8, range: 16, keep: 10, windup: 0.6, recover: 0.5, cd: 1.6, aggro: 18, leash: 32, poise: 0, orb: { speed: 16, radius: 0.28, life: 1.6 }, orbColor: '#ffd8a0', reward: 1, color: 0x6a4a2a },
  fox:           { name: '妖狐', base: 'wolf', hp: 100, atk: 14, def: 2, speed: 5.8, radius: 0.6, height: 1.2, range: 2.0, windup: 0.3, recover: 0.45, cd: 0.75, aggro: 17, leash: 34, poise: 0, reward: 1, color: 0xd8743a, accent: 0xff6ab0, eye: 0xff3a6a, tails: 3 },
  foxElite:      { name: '玉面狐', base: 'wolf', scale: 1.5, hp: 360, atk: 21, def: 6, speed: 6.0, radius: 0.9, height: 1.8, range: 2.6, windup: 0.32, recover: 0.4, cd: 0.75, aggro: 20, leash: 38, poise: 1, reward: 4, color: 0xf0e0d0, accent: 0xff4a8a, eye: 0xff3a6a, tails: 5 },
  ironGuard:     { name: '鐵甲衛', base: 'brute', hp: 420, atk: 29, def: 14, speed: 2.5, radius: 1.15, height: 2.6, range: 2.8, windup: 0.9, recover: 1.0, cd: 2.0, aggro: 13, leash: 26, poise: 1, aoe: 3.0, reward: 4, color: 0x6a5a4a, accent: 0xffb03a },
  // 第二部（第六～十關）
  peacockSpirit: { name: '孔雀翎靈', base: 'wisp', hp: 80, atk: 14, def: 1, speed: 3.6, radius: 0.5, height: 1.6, range: 14, keep: 8, windup: 0.5, recover: 0.5, cd: 1.5, aggro: 17, leash: 32, poise: 0, fly: 1.4, orb: { speed: 11, radius: 0.45, life: 2.5 }, reward: 1, color: 0x3ad8b0, accent: 0xffd34a },
  taoist:        { name: '截教門人', hp: 150, atk: 16, def: 6, speed: 4.4, radius: 0.55, height: 1.85, range: 2.4, windup: 0.4, recover: 0.5, cd: 0.95, aggro: 16, leash: 34, poise: 0, reward: 1, color: 0x3a4a7a, accent: 0xd8e0ff },
  taoistMage:    { name: '截教術士', base: 'taoist', hp: 110, atk: 15, def: 3, speed: 3.6, radius: 0.55, height: 1.85, range: 15, keep: 9, windup: 0.55, recover: 0.5, cd: 1.5, aggro: 18, leash: 34, poise: 0, orb: { speed: 12, radius: 0.5, life: 2.4 }, reward: 1, color: 0x6a3a8a, accent: 0xe0a0ff, mage: true },
  taoistElite:   { name: '截教真傳', base: 'taoist', scale: 1.35, hp: 520, atk: 25, def: 12, speed: 4.6, radius: 0.8, height: 2.5, range: 3.0, windup: 0.42, recover: 0.5, cd: 0.9, aggro: 20, leash: 38, poise: 1, aoe: 2.6, reward: 4, color: 0x1a1a2a, accent: 0xffd34a },
  fairyMaid:     { name: '三霄侍女', base: 'taoist', hp: 120, atk: 15, def: 3, speed: 3.8, radius: 0.5, height: 1.75, range: 14, keep: 8, windup: 0.5, recover: 0.5, cd: 1.4, aggro: 18, leash: 34, poise: 0, orb: { speed: 12, radius: 0.45, life: 2.4 }, reward: 1, color: 0xd87aa8, accent: 0xfff0f8, mage: true },
  formationGolem:{ name: '陣中力士', base: 'brute', hp: 480, atk: 30, def: 14, speed: 2.6, radius: 1.15, height: 2.6, range: 2.8, windup: 0.85, recover: 0.9, cd: 1.9, aggro: 14, leash: 28, poise: 1, aoe: 3.0, reward: 4, color: 0x4a3a5a, accent: 0xb06aff },
  sandGolem:     { name: '黃沙力士', base: 'brute', hp: 500, atk: 30, def: 13, speed: 2.6, radius: 1.15, height: 2.6, range: 2.8, windup: 0.85, recover: 0.9, cd: 1.9, aggro: 14, leash: 28, poise: 1, aoe: 3.2, reward: 4, color: 0xb89a5a, accent: 0xffe08a },
  riverCrab:     { name: '黃河蟹妖', base: 'crab', hp: 420, atk: 28, def: 13, speed: 2.4, radius: 1.3, height: 2.4, range: 3.0, windup: 0.95, recover: 1.0, cd: 2.1, aggro: 13, leash: 26, poise: 1, aoe: 3.0, reward: 3, color: 0x9a7a3a },
  swordSpirit:   { name: '劍靈', hp: 100, atk: 17, def: 4, speed: 6.2, radius: 0.5, height: 1.6, range: 2.2, windup: 0.32, recover: 0.5, cd: 0.8, aggro: 18, leash: 36, poise: 0, fly: 0.8, reward: 1, color: 0xc8d8ff, accent: 0xff3a3a },
  swordSpiritElite: { name: '誅仙劍魄', base: 'swordSpirit', scale: 1.6, hp: 380, atk: 26, def: 8, speed: 6.4, radius: 0.8, height: 2.4, range: 3.0, windup: 0.34, recover: 0.45, cd: 0.75, aggro: 22, leash: 40, poise: 1, fly: 1.0, reward: 4, color: 0xffd0d0, accent: 0xff1a3a },
  heavenGolem:   { name: '金甲力士', base: 'brute', hp: 560, atk: 32, def: 16, speed: 2.7, radius: 1.15, height: 2.6, range: 2.8, windup: 0.8, recover: 0.9, cd: 1.8, aggro: 14, leash: 30, poise: 1, aoe: 3.2, reward: 4, color: 0xc8a040, accent: 0xfff0a0 },
  eye:           { name: '陣眼', hp: 700, atk: 0, def: 6, speed: 0, radius: 1.1, height: 4.4, range: 0, windup: 1, recover: 1, cd: 99, aggro: 0, leash: 0, poise: 1, static: true, reward: 0, color: 0x3a2a4a, accent: 0xb06aff, base: 'stele' },
  supplyCart:    { name: '糧草車', hp: 600, atk: 0, def: 4, speed: 0, radius: 1.3, height: 3, range: 0, windup: 1, recover: 1, cd: 99, aggro: 0, leash: 0, poise: 1, static: true, reward: 0, color: 0x6a4a2a, accent: 0xffb03a, cart: true },
  lamp:          { name: '九曲燈台', hp: 650, atk: 0, def: 5, speed: 0, radius: 1.0, height: 4, range: 0, windup: 1, recover: 1, cd: 99, aggro: 0, leash: 0, poise: 1, static: true, reward: 0, color: 0x8a6a2a, accent: 0xffe04a, base: 'stele' },
  wisp:  { name: '幽冥鬼火', hp: 50, atk: 11, def: 0, speed: 3.0, radius: 0.5, height: 1.6, range: 13, keep: 8, windup: 0.55, recover: 0.5, cd: 1.8, aggro: 16, leash: 28, poise: 0, fly: 1.4, orb: { speed: 9, radius: 0.45, life: 2.5 }, reward: 1, color: 0x5fb8ff },
};

// 測試場景的敵人配置（x, z, 類型）
export const FS_SPAWNS = [
  ['imp', -4, 34], ['imp', 4, 32], ['imp', 0, 28],
  ['imp', -7, 12], ['imp', 6, 10], ['wisp', 0, 6],
  ['brute', 0, -10],
  ['imp', -8, -44], ['imp', 8, -46], ['wisp', -12, -54], ['wisp', 12, -54], ['brute', 0, -52],
  ['brute', 0, -66], ['imp', -6, -64], ['imp', 6, -64],
  // 延伸區域：西側竹林
  ['imp', -48, 26], ['imp', -58, 18], ['imp', -45, 10], ['wisp', -60, -10], ['wisp', -46, -28],
  // 東側荷花池
  ['wisp', 50, -2], ['wisp', 60, -14], ['imp', 40, 4], ['imp', 44, -18],
  // 神殿後山道
  ['imp', -18, -96], ['imp', 18, -96], ['brute', 0, -114],
  // 天壇祭壇
  ['brute', -10, -132], ['brute', 10, -132], ['imp', -16, -146], ['imp', 16, -146], ['wisp', -8, -156], ['wisp', 8, -156],
];
// 第一關 Boss：神化妲己（九尾天狐）
export const FS_BOSS = {
  daji: {
    name: '神化妲己・九尾天狐', model: 'daji_d', hp: 5700, atk: 26, def: 8, speed: 3.4, radius: 1.1, height: 3.6, aggro: 40,
    poise: 0.07, stagger: 1.6,                      // 累積傷害達最大體力 7% → 破防踉蹌 1.6 秒
    phase2: { name: '九尾怒焰', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['imp', -8, -128], ['imp', 8, -128], ['wisp', 0, -124]] },
    moves: {
      claw:    { range: 3.6, arcDeg: 130, windup: 0.6, recover: 0.7, mul: 1.0, cd: 1.2 },
      orbs:    { count: 5, count2: 8, spread: 60, windup: 0.75, recover: 0.8, mul: 0.65, cd: 1.6, orb: { speed: 11, radius: 0.55, life: 2.6 } }, // 狐火彈幕
      storm:   { radius: 6, windup: 1.1, recover: 1.0, mul: 1.5, cd: 1.8 },
      blink:   { cd: 7 },
    },
    ai: { near: [['claw', 7], ['storm', 3]], mid: [['storm', 4], ['orbs', 3], ['chase', 3]], far: [['orbs', 7], ['chase', 3]] },
  },
  // 第二關：東海三太子敖丙（程序化長龍）
  aobing: {
    name: '東海三太子・敖丙', model: 'aobing_d', hp: 7000, atk: 28, def: 9, speed: 3.6, radius: 1.4, height: 3.8, aggro: 50, keep: 4.5, color: '#7ad8ff', warn: '#3a8aff',
    poise: 0.07, stagger: 1.5,
    phase2: { name: '龍王之怒', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['jelly', -10, -140], ['jelly', 10, -140], ['shrimp', -6, -132], ['shrimp', 6, -132]] },
    moves: {
      claw:   { range: 10, arcDeg: 50, windup: 0.9, recover: 0.8, mul: 1.2, cd: 1.4 },    // 龍息（前方長扇形）
      storm:  { radius: 6.5, windup: 1.0, recover: 0.9, mul: 1.3, cd: 1.6 },            // 神龍擺尾（周身）
      charge: { dist: 22, width: 3.2, time: 0.55, windup: 1.0, recover: 1.0, mul: 1.6, cd: 1.8 }, // 衝浪俯衝
      spouts: { count: 3, count2: 5, radius: 2.4, windup: 1.3, recover: 0.8, mul: 1.3, cd: 1.6 }, // 水柱
      orbs:   { count: 6, count2: 9, spread: 80, windup: 0.8, recover: 0.8, mul: 0.6, cd: 1.5, orb: { speed: 12, radius: 0.6, life: 2.4 } }, // 水彈
    },
    ai: { near: [['storm', 5], ['claw', 3]], mid: [['claw', 4], ['spouts', 3], ['charge', 2]], far: [['charge', 4], ['spouts', 3], ['orbs', 3]] },
  },
  // 第三關：雷獸夔（程序化，一足雷獸）
  kui: {
    name: '雷獸・夔', model: 'kui_boss', hp: 8600, atk: 30, def: 12, speed: 3.2, radius: 1.7, height: 4.2, aggro: 50, keep: 3.6, color: '#fff36a', warn: '#ffc83a',
    poise: 0.065, stagger: 1.5,
    phase2: { name: '萬雷擂鼓', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['wolf', -10, -150], ['wolf', 10, -150], ['thunderSpirit', 0, -144]] },
    moves: {
      claw:   { range: 4.4, arcDeg: 120, windup: 0.7, recover: 0.8, mul: 1.1, cd: 1.2 },   // 牛角衝頂
      storm:  { radius: 7.5, windup: 1.2, recover: 1.1, mul: 1.6, cd: 1.8 },             // 雷鼓震地
      charge: { dist: 18, width: 3.6, time: 0.6, windup: 0.9, recover: 1.2, mul: 1.5, cd: 1.8 }, // 跳躍衝撞
      spouts: { count: 4, count2: 7, radius: 2.2, windup: 1.2, recover: 0.7, mul: 1.2, cd: 1.5 }, // 落雷
      orbs:   { count: 5, count2: 8, spread: 70, windup: 0.75, recover: 0.8, mul: 0.6, cd: 1.5, orb: { speed: 13, radius: 0.5, life: 2.2 } }, // 雷球
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['spouts', 4], ['charge', 3], ['storm', 2]], far: [['spouts', 4], ['orbs', 3], ['charge', 3]] },
  },
  // 第四關：九頭雉雞精（程序化，九首火鳥）
  pheasant: {
    name: '九頭雉雞精', model: 'pheasant_boss', hp: 10000, atk: 31, def: 12, speed: 3.8, radius: 2.0, height: 4.6, aggro: 50, keep: 4.2, color: '#ff7a3a', warn: '#ff3a2a',
    poise: 0.06, stagger: 1.4,
    phase2: { name: '九首焚天', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['jiangshi', -10, -146], ['jiangshi', 10, -146], ['ghost', -6, -138], ['ghost', 6, -138]] },
    moves: {
      claw:   { range: 4.8, arcDeg: 140, windup: 0.65, recover: 0.7, mul: 1.1, cd: 1.2 },  // 九首啄擊
      orbs:   { count: 9, count2: 13, spread: 110, windup: 0.85, recover: 0.8, mul: 0.55, cd: 1.5, orb: { speed: 12, radius: 0.55, life: 2.4 } }, // 九首噴火
      storm:  { radius: 7, windup: 1.1, recover: 1.0, mul: 1.5, cd: 1.7 },              // 振翅狂風
      spouts: { count: 5, count2: 8, radius: 2.0, windup: 1.2, recover: 0.7, mul: 1.15, cd: 1.5 }, // 火羽雨
      charge: { dist: 20, width: 3.4, time: 0.5, windup: 0.9, recover: 1.1, mul: 1.5, cd: 1.7 }, // 俯衝
      blink:  { cd: 9 },
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['orbs', 4], ['spouts', 3], ['charge', 2]], far: [['orbs', 4], ['spouts', 3], ['charge', 3]] },
  },
  // 第五關中頭目：玉石琵琶精（飄浮的玉琵琶，音波攻擊）
  pipa: {
    name: '玉石琵琶精', model: 'pipa_boss', hp: 4900, atk: 26, def: 8, speed: 3.0, radius: 1.4, height: 3.4, aggro: 50, keep: 6, color: '#9affd8', warn: '#3affb0',
    poise: 0.08, stagger: 1.3,
    phase2: { name: '十面埋伏', at: 0.5, speedMul: 1.25, windupMul: 0.8, summon: [['fox', -8, -94], ['fox', 8, -94]] },
    moves: {
      orbs:   { count: 7, count2: 12, spread: 360, windup: 0.8, recover: 0.7, mul: 0.55, cd: 1.4, orb: { speed: 10, radius: 0.5, life: 2.6 } }, // 音波環
      storm:  { radius: 6, windup: 1.0, recover: 0.9, mul: 1.3, cd: 1.6 },               // 裂弦震波
      spouts: { count: 4, count2: 6, radius: 2.2, windup: 1.1, recover: 0.7, mul: 1.1, cd: 1.5 }, // 琴音爆點
      claw:   { range: 9, arcDeg: 40, windup: 0.8, recover: 0.7, mul: 1.1, cd: 1.3 },     // 弦刃（長扇形）
      blink:  { cd: 6 },
    },
    ai: { near: [['storm', 5], ['claw', 2]], mid: [['orbs', 4], ['claw', 3], ['spouts', 3]], far: [['orbs', 4], ['spouts', 4], ['chase', 2]] },
  },
  // 第五關最終 Boss：九尾妖狐・妲己真身（三階段）
  jiuwei: {
    /* 模型＝獸神化妲己（E:\神話封神\動作模型\獸神化妲己_anim.glb → daji_s.glb，和玩家獸形共用） */
    name: '九尾妖狐・妲己真身', model: 'daji_s', hp: 13200, atk: 33, def: 13, speed: 4.0, radius: 2.4, height: 5.2, aggro: 60, keep: 4.6, color: '#ff4a8a', warn: '#ff2a5a',
    poise: 0.055, stagger: 1.3,
    phase2: { name: '九尾怒焰', at: 0.6, speedMul: 1.25, windupMul: 0.85, summon: [['fox', -10, -146], ['fox', 10, -146], ['foxElite', 0, -140]] },
    phase3: { name: '九尾天狐・狂', at: 0.25, speedMul: 1.45, windupMul: 0.7, summon: [['foxElite', -9, -144], ['foxElite', 9, -144], ['ghostElite', 0, -136]] },
    moves: {
      claw:   { range: 5.2, arcDeg: 150, windup: 0.6, recover: 0.65, mul: 1.15, cd: 1.1 }, // 狐爪撕裂
      orbs:   { count: 9, count2: 14, count3: 18, spread: 140, windup: 0.8, recover: 0.75, mul: 0.55, cd: 1.4, orb: { speed: 12.5, radius: 0.6, life: 2.6 } }, // 九尾狐火
      storm:  { radius: 8, windup: 1.1, recover: 1.0, mul: 1.6, cd: 1.6 },               // 九尾掃蕩
      spouts: { count: 5, count2: 7, count3: 9, radius: 2.3, windup: 1.15, recover: 0.7, mul: 1.2, cd: 1.4 }, // 狐火柱
      charge: { dist: 24, width: 3.8, time: 0.55, windup: 0.85, recover: 1.0, mul: 1.6, cd: 1.6 }, // 天狐撲殺
      blink:  { cd: 7 },
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['orbs', 3], ['spouts', 3], ['charge', 3]], far: [['orbs', 4], ['spouts', 3], ['charge', 3]] },
  },
  // ===== 第二部 =====
  // 第六關：孔宣（五色神光：每隔一段時間神光護體，正面攻擊大幅減傷，要繞到背後打）
  kongxuan: {
    name: '孔宣・五色神光', model: 'kongxuan_boss', phaseModels: { 2: 'kongxuan_s2' }, view: 'kongxuan', hp: 13300, atk: 36, def: 13, speed: 4.0, radius: 1.3, height: 3.6, aggro: 50, keep: 3.4, color: '#ffd34a', warn: '#ff5a2a',
    poise: 0.06, stagger: 1.3, shield: { every: 9, dur: 3.5, reduce: 0.85 },
    phase2: { name: '五色神光・全開', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['soldier', -10, -146], ['soldier', 10, -146], ['peacockSpirit', -6, -138], ['peacockSpirit', 6, -138]] },
    moves: {
      claw:   { range: 4.4, arcDeg: 150, windup: 0.55, recover: 0.65, mul: 1.15, cd: 1.1 },
      orbs:   { count: 5, count2: 10, spread: 80, rainbow: true, windup: 0.75, recover: 0.75, mul: 0.6, cd: 1.4, orb: { speed: 13, radius: 0.55, life: 2.4 } },
      storm:  { radius: 7, windup: 1.0, recover: 0.9, mul: 1.5, cd: 1.6 },
      spouts: { count: 5, count2: 8, radius: 2.1, windup: 1.1, recover: 0.7, mul: 1.15, cd: 1.4 },
      blink:  { cd: 7 },
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['orbs', 4], ['spouts', 3], ['claw', 2]], far: [['orbs', 4], ['spouts', 4]] },
  },
  // 第七關：聞仲（騎墨麒麟、雌雄金鞭、天眼）。場上陣眼每多一座，傷害減免 20%
  wenzhong: {
    name: '聞太師・聞仲', model: 'wenzhong_boss', phaseModels: { 2: 'wenzhong_s2' }, view: 'wenzhong', hp: 12700, atk: 35, def: 14, speed: 4.2, radius: 1.8, height: 4.2, aggro: 50, keep: 3.8, color: '#b06aff', warn: '#ff3a8a',
    poise: 0.06, stagger: 1.3,
    phase2: { name: '天眼開・雷鳴九天', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['taoist', -10, -146], ['taoist', 10, -146], ['taoistMage', 0, -138]] },
    moves: {
      claw:   { range: 5.2, arcDeg: 170, windup: 0.6, recover: 0.7, mul: 1.2, cd: 1.1 },
      charge: { dist: 24, width: 3.8, time: 0.55, windup: 0.85, recover: 1.0, mul: 1.6, cd: 1.6 },
      spouts: { count: 5, count2: 8, radius: 2.2, windup: 1.1, recover: 0.7, mul: 1.2, cd: 1.4 },
      storm:  { radius: 7.5, windup: 1.1, recover: 1.0, mul: 1.6, cd: 1.7 },
      orbs:   { count: 7, count2: 11, spread: 90, windup: 0.8, recover: 0.8, mul: 0.6, cd: 1.5, orb: { speed: 13, radius: 0.55, life: 2.4 } },
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['charge', 3], ['spouts', 3], ['orbs', 2]], far: [['charge', 4], ['spouts', 3], ['orbs', 3]] },
  },
  // 第八關：三霄娘娘（同時三位，倒下一位其餘兩位暴怒）
  yunxiao: {
    name: '雲霄娘娘', model: 'yunxiao_boss', view: 'sister', vcol: '#7ab8ff', weapon: 'dou', hp: 7400, atk: 38, def: 14, speed: 3.89, radius: 1.0, height: 2.8, aggro: 50, keep: 7, color: '#7ab8ff', warn: '#3a6aff',
    poise: 0.09, stagger: 1.2,
    phase2: { name: '混元金斗', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['fairyMaid', -8, -146]] },
    moves: {
      orbs:   { count: 6, count2: 9, spread: 70, windup: 0.75, recover: 0.75, mul: 0.6, cd: 1.5, orb: { speed: 12, radius: 0.5, life: 2.5 } },
      spouts: { count: 4, count2: 6, radius: 2.4, windup: 1.2, recover: 0.7, mul: 1.2, cd: 1.6 },
      blink:  { cd: 8 },
    },
    ai: { near: [['spouts', 5]], mid: [['orbs', 4], ['spouts', 4]], far: [['orbs', 5], ['spouts', 3]] },
  },
  qiongxiao: {
    name: '瓊霄娘娘', model: 'qiongxiao_boss', view: 'sister', vcol: '#ffd34a', weapon: 'scissors', hp: 7400, atk: 40, def: 14, speed: 4.75, radius: 1.0, height: 2.8, aggro: 50, keep: 3.2, color: '#ffd34a', warn: '#ff8a2a',
    poise: 0.09, stagger: 1.2,
    phase2: { name: '金蛟剪', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['fairyMaid', 8, -146]] },
    moves: {
      claw:   { range: 4.6, arcDeg: 120, windup: 0.55, recover: 0.6, mul: 1.15, cd: 1.0 },
      charge: { dist: 20, width: 3.0, time: 0.45, windup: 0.8, recover: 0.9, mul: 1.5, cd: 1.5 },
    },
    ai: { near: [['claw', 6]], mid: [['charge', 5], ['claw', 2]], far: [['charge', 6]] },
  },
  bixiao: {
    name: '碧霄娘娘', model: 'bixiao_boss', view: 'sister', vcol: '#6aff9a', weapon: 'pearl', hp: 7400, atk: 38, def: 14, speed: 4.21, radius: 1.0, height: 2.8, aggro: 50, keep: 4, color: '#6aff9a', warn: '#2ac85a',
    poise: 0.09, stagger: 1.2,
    phase2: { name: '九曲黃河', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['fairyMaid', 0, -140]] },
    moves: {
      storm:  { radius: 6.5, windup: 1.0, recover: 0.9, mul: 1.4, cd: 1.5 },
      orbs:   { count: 10, count2: 14, spread: 360, windup: 0.8, recover: 0.7, mul: 0.5, cd: 1.5, orb: { speed: 10, radius: 0.45, life: 2.6 } },
      blink:  { cd: 6 },
    },
    ai: { near: [['storm', 6], ['orbs', 2]], mid: [['orbs', 5], ['storm', 2]], far: [['orbs', 5]] },
  },
  // 第九關：誅仙四劍（四把巨劍各守一門，不會離開自己的門太遠）
  zhuxian: { name: '誅仙劍', view: 'sword', vcol: '#ff4a4a', anchor: 10, hp: 6000, atk: 38, def: 15, speed: 3.67, radius: 1.0, height: 4.8, aggro: 60, keep: 8, color: '#ff4a4a', warn: '#ff2a2a', poise: 0.1, stagger: 1.1,
    phase2: { name: '誅仙', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['swordSpirit', -14, -146]] },
    moves: { orbs: { count: 7, count2: 11, spread: 80, windup: 0.8, recover: 0.8, mul: 0.6, cd: 1.6, orb: { speed: 14, radius: 0.45, life: 2.4 } } }, ai: { near: [['orbs', 1]], mid: [['orbs', 1]], far: [['orbs', 1]] } },
  luxian: { name: '戮仙劍', view: 'sword', vcol: '#ffa03a', anchor: 10, hp: 6000, atk: 38, def: 15, speed: 3.67, radius: 1.0, height: 4.8, aggro: 60, keep: 8, color: '#ffa03a', warn: '#ff7a2a', poise: 0.1, stagger: 1.1,
    phase2: { name: '戮仙', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['swordSpirit', 14, -146]] },
    moves: { spouts: { count: 4, count2: 6, radius: 2.2, windup: 1.2, recover: 0.8, mul: 1.2, cd: 1.7 } }, ai: { near: [['spouts', 1]], mid: [['spouts', 1]], far: [['spouts', 1]] } },
  xianxian: { name: '陷仙劍', view: 'sword', vcol: '#4aa0ff', anchor: 10, hp: 6000, atk: 38, def: 15, speed: 3.89, radius: 1.0, height: 4.8, aggro: 60, keep: 3, color: '#4aa0ff', warn: '#2a6aff', poise: 0.1, stagger: 1.1,
    phase2: { name: '陷仙', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['swordSpirit', -14, -158]] },
    moves: { storm: { radius: 6.5, windup: 1.0, recover: 0.9, mul: 1.4, cd: 1.5 }, claw: { range: 4.4, arcDeg: 120, windup: 0.6, recover: 0.6, mul: 1.1, cd: 1.1 } }, ai: { near: [['storm', 4], ['claw', 4]], mid: [['chase', 1]], far: [['chase', 1]] } },
  juexian: { name: '絕仙劍', view: 'sword', vcol: '#c86aff', anchor: 12, hp: 6000, atk: 40, def: 15, speed: 3.89, radius: 1.0, height: 4.8, aggro: 60, keep: 3.5, color: '#c86aff', warn: '#a03aff', poise: 0.1, stagger: 1.1,
    phase2: { name: '絕仙', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['swordSpirit', 14, -158]] },
    moves: { charge: { dist: 18, width: 3.0, time: 0.45, windup: 0.85, recover: 1.0, mul: 1.5, cd: 1.6 }, claw: { range: 4.2, arcDeg: 110, windup: 0.6, recover: 0.6, mul: 1.1, cd: 1.1 } }, ai: { near: [['claw', 5]], mid: [['charge', 5]], far: [['charge', 5]] } },
  // 第九關中頭目：多寶道人
  duobao: {
    name: '多寶道人', model: 'duobao_boss', view: 'tongtian', vcol: '#3a8a6a', hp: 7800, atk: 34, def: 13, speed: 3.4, radius: 1.3, height: 3.4, aggro: 50, keep: 6, color: '#7affc8', warn: '#2ac88a',
    poise: 0.08, stagger: 1.2,
    phase2: { name: '多寶塔', at: 0.5, speedMul: 1.25, windupMul: 0.8, summon: [['swordSpirit', -8, -96], ['swordSpirit', 8, -96]] },
    moves: {
      orbs:   { count: 8, count2: 12, spread: 120, windup: 0.8, recover: 0.75, mul: 0.55, cd: 1.4, orb: { speed: 12, radius: 0.5, life: 2.5 } },
      spouts: { count: 4, count2: 6, radius: 2.2, windup: 1.1, recover: 0.7, mul: 1.15, cd: 1.5 },
      storm:  { radius: 6, windup: 1.0, recover: 0.9, mul: 1.3, cd: 1.6 },
      blink:  { cd: 7 },
    },
    ai: { near: [['storm', 5], ['spouts', 2]], mid: [['orbs', 4], ['spouts', 3]], far: [['orbs', 4], ['spouts', 3]] },
  },
  // 第十關中頭目：金靈聖母
  jinling: {
    name: '金靈聖母', model: 'jinling_boss', view: 'sister', vcol: '#ffe08a', weapon: 'pearl', hp: 8800, atk: 37, def: 14, speed: 4.0, radius: 1.1, height: 3.0, aggro: 50, keep: 4.5, color: '#ffe08a', warn: '#ffb03a',
    poise: 0.08, stagger: 1.2,
    phase2: { name: '四象塔', at: 0.5, speedMul: 1.3, windupMul: 0.8, summon: [['taoistElite', 0, -94]] },
    moves: {
      claw:   { range: 4.6, arcDeg: 140, windup: 0.55, recover: 0.6, mul: 1.15, cd: 1.0 },
      orbs:   { count: 12, count2: 16, spread: 360, windup: 0.8, recover: 0.7, mul: 0.5, cd: 1.5, orb: { speed: 11, radius: 0.5, life: 2.6 } },
      charge: { dist: 20, width: 3.2, time: 0.5, windup: 0.8, recover: 0.9, mul: 1.5, cd: 1.5 },
      blink:  { cd: 7 },
    },
    ai: { near: [['claw', 6]], mid: [['orbs', 4], ['charge', 3]], far: [['charge', 4], ['orbs', 4]] },
  },
  // 第十關最終 Boss：通天教主（三階段）
  tongtian: {
    name: '通天教主', model: 'tongtian_boss', phaseModels: { 2: 'tongtian_s2' }, phaseSwords: 2, view: 'tongtian', vcol: '#4a3a8a', hp: 24600, atk: 45, def: 18, speed: 4.1, radius: 1.8, height: 5.0, aggro: 60, keep: 5, color: '#c8a0ff', warn: '#ff3a8a',
    poise: 0.05, stagger: 1.2,
    phase2: { name: '萬仙來朝', at: 0.6, speedMul: 1.25, windupMul: 0.85, summon: [['taoistElite', -10, -146], ['taoistElite', 10, -146], ['swordSpiritElite', 0, -140]] },
    phase3: { name: '誅仙四劍・天地同滅', at: 0.25, speedMul: 1.45, windupMul: 0.7, summon: [['swordSpiritElite', -9, -144], ['swordSpiritElite', 9, -144], ['heavenGolem', 0, -136]] },
    moves: {
      claw:   { range: 5.4, arcDeg: 160, windup: 0.6, recover: 0.65, mul: 1.2, cd: 1.1 },
      orbs:   { count: 10, count2: 14, count3: 20, spread: 150, rainbow: true, windup: 0.8, recover: 0.75, mul: 0.55, cd: 1.4, orb: { speed: 13, radius: 0.6, life: 2.6 } },
      storm:  { radius: 8.5, windup: 1.1, recover: 1.0, mul: 1.6, cd: 1.6 },
      spouts: { count: 6, count2: 8, count3: 11, radius: 2.3, windup: 1.1, recover: 0.7, mul: 1.2, cd: 1.4 },
      charge: { dist: 24, width: 4.0, time: 0.5, windup: 0.85, recover: 1.0, mul: 1.6, cd: 1.6 },
      blink:  { cd: 6 },
    },
    ai: { near: [['claw', 5], ['storm', 4]], mid: [['orbs', 3], ['spouts', 3], ['charge', 3]], far: [['orbs', 4], ['spouts', 3], ['charge', 3]] },
  },
};
// 第一關「妖亂村口」關卡資料（GM 編輯器可改）：
// roamers：開場就在地圖上的妖獸（天壇上的改成 Boss 戰）；前 3 隻村口山魈是追殺村民的追兵。
// areas：依序推進的區域，每區有結界（barrierZ，清空前無法往北）、區域範圍 zone [北界 z, 南界 z]、
//        waves：at 'enter' 進入區域時出現的伏兵；at 'clear' 區域清空後再出現的增援（精英）。
export const FS_STAGE1 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 10 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），集中在關卡前段、補得比較多（新手關比較難撐，多放雞腿和仙桃），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -2, 32], ['bun', 8, 18], ['drum', 4, 2], ['peach', -4, -26], ['bun', 12, -46], ['drum', -8, -58], ['drum', -19, -84], ['bun', 10, -100], ['peach', -6, -134], ['peach', 6, -134]],
  roamers: FS_SPAWNS.slice(0, FS_SPAWNS.length - 6),
  areas: [
    { id: 'village', name: '村落', objective: '清除村中妖獸', zone: [-15, 52], barrierZ: -15, respawn: [0, 50],
      waves: [
        { at: 'enter', text: '妖獸從屋後衝出來了！', spawns: [['imp', -16, 20], ['imp', 16, 28], ['imp', -15, 4], ['imp', 15, 12], ['wisp', -8, 18], ['impElite', 0, 14]] },
        { at: 'clear', text: '更多妖獸從林子裡竄出！', spawns: [['imp', -16, 20], ['imp', 16, 28], ['wisp', -15, 4], ['wisp', 15, 12], ['brute', 0, 24]] },
        { at: 'clear', text: '小妖頭目率眾反撲！', spawns: [['impElite', -8, 14], ['impElite', 8, 18], ['imp', -15, 4], ['imp', 15, 12], ['wisp', 0, 30]] },
      ] },
    { id: 'plaza', name: '神殿前廣場', objective: '擊破神殿前的妖獸', zone: [-73, -15], barrierZ: -73, respawn: [0, -26],
      waves: [
        { at: 'enter', text: '牌樓後有伏兵！', spawns: [['imp', -6, -36], ['imp', 6, -36], ['imp', -12, -46], ['imp', 12, -46], ['wisp', -16, -60], ['wisp', 16, -60]] },
        { at: 'clear', text: '神殿石燈亮起……鬼火群聚！', spawns: [['wisp', -6, -36], ['wisp', 6, -36], ['wispElite', -12, -46], ['imp', 12, -46], ['imp', -16, -60], ['imp', 16, -60]] },
        { at: 'clear', text: '力士妖從牌樓後殺出！', spawns: [['brute', -8, -58], ['brute', 8, -58], ['imp', -6, -36], ['imp', 6, -36], ['wisp', -14, -44], ['wisp', 14, -44]] },
        { at: 'clear', text: '妖氣增強！精英妖獸出現', spawns: [['impElite', -8, -58], ['impElite', 8, -58], ['wispElite', 0, -66], ['brute', -14, -44], ['brute', 14, -44]] },
      ] },
    { id: 'path', name: '後山道', objective: '突破山道伏兵', zone: [-117, -73], barrierZ: -117, respawn: [-19, -75],
      waves: [
        { at: 'enter', text: '山道兩側埋伏！', spawns: [['imp', -19, -84], ['imp', 19, -84], ['wisp', -24, -92], ['wisp', 24, -92], ['imp', -10, -100], ['imp', 10, -100]] },
        { at: 'clear', text: '山上落石滾滾，伏兵再現！', spawns: [['brute', -19, -84], ['brute', 19, -84], ['imp', -24, -92], ['imp', 24, -92], ['wispElite', -10, -100], ['impElite', 10, -100]] },
        { at: 'clear', text: '鬼火在山道上四處亂竄！', spawns: [['wisp', -19, -84], ['wisp', 19, -84], ['wisp', -10, -100], ['wisp', 10, -100], ['imp', -24, -92], ['imp', 24, -92]] },
        { at: 'clear', text: '鬼王擋住去路！', spawns: [['wispElite', -6, -110], ['wispElite', 6, -110], ['impElite', 0, -106]] },
      ] },
  ],
};
export const FS_STAGE1_SPAWNS = FS_STAGE1.roamers;

// 第二關「東海龍威」（陳塘關・東海之濱）：城內出發 → 市集 → 沙灘 → 海上棧道 → 海上祭台 Boss 敖丙
export const FS_STAGE2 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 9 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），集中在關卡前段、補得比較多（新手關比較難撐，多放雞腿和仙桃），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 35], ['bun', 7, 18], ['drum', 1, 11], ['peach', -4, -9], ['drum', 0, -34], ['bun', 0, -88], ['drum', 0, -112], ['peach', -6, -144], ['peach', 6, -144]],
  roamers: [['shrimp', -5, 34], ['shrimp', 6, 28], ['shrimp', -7, 20], ['jelly', 0, 14], ['shrimp', 7, 8], ['crab', -14, -14], ['shrimp', 12, -20], ['jelly', -6, -30], ['shrimp', 18, -36], ['crab', 10, -46], ['shrimp', -20, -44], ['jelly', 0, -80], ['shrimp', 0, -96], ['shrimp', 0, -110]],
  areas: [
    { id: 'market', name: '陳塘關市集', objective: '擊退上岸的蝦兵', zone: [0, 45], barrierZ: 0, respawn: [0, 52],
      waves: [
        { at: 'enter', text: '蝦兵從巷子裡湧出來了！', spawns: [['shrimp', -9, 38], ['shrimp', 9, 33], ['shrimp', -9, 22], ['shrimp', 9, 18], ['jelly', 0, 26]] },
        { at: 'clear', text: '更多蝦兵從碼頭爬上來！', spawns: [['shrimp', -9, 38], ['shrimp', 9, 33], ['crab', -9, 22], ['crab', 9, 18], ['jelly', 0, 26], ['jelly', 0, 12]] },
        { at: 'clear', text: '蝦兵統領現身！', spawns: [['shrimpElite', 0, 12], ['shrimp', -6, 6], ['shrimp', 6, 6]] },
      ] },
    { id: 'beach', name: '東海之濱', objective: '清除沙灘上的妖兵', zone: [-58, 0], barrierZ: -58, respawn: [0, -4],
      waves: [
        { at: 'enter', text: '浪頭裡衝出一群妖兵！', spawns: [['shrimp', -12, -24], ['shrimp', 12, -26], ['crab', 0, -34], ['jelly', -16, -40], ['jelly', 16, -40], ['shrimp', 0, -50]] },
        { at: 'clear', text: '第二波浪潮湧上沙灘！', spawns: [['shrimp', -12, -24], ['shrimp', 12, -26], ['shrimp', 0, -34], ['crab', -16, -40], ['crab', 16, -40], ['jellyElite', 0, -50]] },
        { at: 'clear', text: '海霧中又冒出水母群！', spawns: [['jelly', -12, -24], ['jelly', 12, -26], ['shrimpElite', -16, -40], ['shrimp', 16, -40], ['shrimp', 0, -50], ['crab', 0, -34]] },
        { at: 'clear', text: '蟹將率軍登陸！', spawns: [['crab', -10, -48], ['crab', 10, -48], ['jellyElite', 0, -54], ['shrimpElite', 0, -44]] },
      ] },
    { id: 'causeway', name: '海上棧道', objective: '突破棧道上的守軍', zone: [-124, -58], barrierZ: -124, respawn: [0, -56],
      waves: [
        { at: 'enter', text: '巡海夜叉擋住了棧道！', spawns: [['shrimp', -2, -72], ['shrimp', 2, -78], ['jelly', 0, -88], ['shrimp', -2, -100], ['shrimp', 2, -104]] },
        { at: 'clear', text: '夜叉召來援軍！', spawns: [['crab', -2, -72], ['crab', 2, -78], ['shrimp', 0, -88], ['jelly', -2, -100], ['shrimpElite', 2, -104]] },
        { at: 'clear', text: '海浪拍上棧道，蝦兵再度湧現！', spawns: [['shrimp', -2, -72], ['shrimp', 2, -78], ['shrimp', -2, -88], ['shrimp', 2, -100], ['jellyElite', 0, -104]] },
        { at: 'clear', text: '水母妖后浮出海面！', spawns: [['jellyElite', 0, -112], ['shrimpElite', 0, -118], ['jelly', -2, -106]] },
      ] },
  ],
  boss: { kind: 'aobing', pos: [0, -150], trigger: -127, checkpoint: [0, -120] },
};
// 第三關「燕山雷鳴」（燕山・雷雨）：山腳荒村 → 松林古道 → 雷鳴峽谷 → 石階 → 山頂雷壇 Boss 雷獸夔
export const FS_STAGE3 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 9 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），集中在關卡前段、補得比較多（新手關比較難撐，多放雞腿和仙桃），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 33], ['drum', 4, 6], ['drum', -4, -17], ['peach', 3, -33], ['bun', 0, -48], ['drum', -6, -86], ['bun', 6, -100], ['peach', -6, -146], ['peach', 6, -146]],
  roamers: [['wolf', -6, 30], ['wolf', 6, 26], ['thunderSpirit', 0, 18], ['wolf', -8, 6], ['wolf', 10, -4], ['rockGolem', 0, -16], ['thunderSpirit', -10, -28], ['wolf', 8, -36], ['wolf', -6, -60], ['thunderSpirit', 6, -70], ['rockGolem', 0, -84], ['wolf', 4, -104], ['wolf', -4, -110]],
  areas: [
    { id: 'ruins', name: '山腳荒村', objective: '擊退雷狼群', zone: [-10, 52], barrierZ: -10, respawn: [0, 52],
      waves: [
        { at: 'enter', text: '雷狼群從廢屋後包圍過來！', spawns: [['wolf', -14, 36], ['wolf', 14, 34], ['wolf', -14, 18], ['wolf', 14, 14], ['thunderSpirit', 0, 24]] },
        { at: 'clear', text: '更多雷狼聞聲趕來！', spawns: [['wolf', -14, 36], ['wolf', 14, 34], ['wolf', -14, 18], ['wolf', 14, 14], ['thunderSpirit', -6, 24], ['thunderSpirit', 6, 24]] },
        { at: 'clear', text: '雷狼王長嚎！', spawns: [['wolfElite', 0, 6], ['wolf', -8, 2], ['wolf', 8, 2]] },
      ] },
    { id: 'forest', name: '松林古道', objective: '穿過雷擊松林', zone: [-56, -10], barrierZ: -56, respawn: [0, -12],
      waves: [
        { at: 'enter', text: '雷靈在松林間閃爍！', spawns: [['thunderSpirit', -10, -24], ['thunderSpirit', 10, -30], ['wolf', -6, -38], ['wolf', 6, -42], ['rockGolem', 0, -48]] },
        { at: 'clear', text: '松林深處雷光再閃！', spawns: [['wolf', -10, -24], ['wolf', 10, -30], ['thunderSpirit', -6, -38], ['thunderSpirit', 6, -42], ['wolfElite', 0, -48]] },
        { at: 'clear', text: '落雷劈開古松，雷靈四散！', spawns: [['thunderSpirit', -10, -24], ['thunderSpirit', 10, -30], ['thunderSpirit', 0, -48], ['wolf', -6, -38], ['wolf', 6, -42]] },
        { at: 'clear', text: '雷岩傀從山壁中甦醒！', spawns: [['rockGolem', -8, -50], ['rockGolem', 8, -50], ['thunderSpirit', 0, -54]] },
      ] },
    { id: 'gorge', name: '雷鳴峽谷', objective: '突破峽谷伏兵', zone: [-118, -56], barrierZ: -118, respawn: [0, -58],
      waves: [
        { at: 'enter', text: '峽谷兩側雷光大作！', spawns: [['wolf', -5, -70], ['wolf', 5, -74], ['thunderSpirit', -6, -86], ['thunderSpirit', 6, -90], ['wolf', 0, -100]] },
        { at: 'clear', text: '峽谷上方滾下雷岩！', spawns: [['rockGolem', -5, -70], ['rockGolem', 5, -74], ['wolf', -6, -86], ['wolf', 6, -90], ['thunderSpirit', 0, -100], ['wolfElite', 0, -80]] },
        { at: 'clear', text: '狼嚎在峽谷裡迴盪！', spawns: [['wolf', -5, -70], ['wolf', 5, -74], ['wolf', -6, -86], ['wolf', 6, -90], ['thunderSpirit', -6, -100], ['thunderSpirit', 6, -100]] },
        { at: 'clear', text: '雷狼王與雷岩傀擋在石階前！', spawns: [['wolfElite', -4, -110], ['rockGolem', 4, -112], ['thunderSpirit', 0, -114]] },
      ] },
  ],
  boss: { kind: 'kui', pos: [0, -152], trigger: -124, checkpoint: [0, -122] },
};
export const FS_ACTIVE_RANGE = 75; // 距離主角超過此範圍的妖獸暫停 AI 並隱藏（手機效能）

// 傷害公式（規格書 5）：max(1, 攻擊力×技能倍率 － 防禦)，可暴擊
export function calcDamage(atk, mul, def, { crit = 0, critMul = 1.5, rand = Math.random } = {}) {
  const isCrit = rand() < crit;
  const dmg = Math.max(1, atk * mul - def) * (isCrit ? critMul : 1);
  return { dmg: Math.round(dmg), crit: isCrit };
}

// ---- 技能特效（GM 編輯器可改；顏色用 #rrggbb）----
export const FS_FX = {
  human: { slash: '#d8f0ff', heavy: '#ffe39a', skill: '#ffe39a', spin: '#bfe6ff', wave: '#bfe8ff', waveScale: 1, transformPillar: '#ffe8b0' },
  souls: {
    // element：命中／變身的屬性粒子（light 神光、fox 狐火、fire 火焰、thunder 雷電）；elemColor：屬性粒子顏色
    yangjian: { element: 'light', elemColor: '#8fd0ff', slash: '#9fd8ff', mark: '#ffd36a', nova1: '#fff2b0', nova2: '#9fd8ff', burst: '#9fd8ff', pillar: '#bfe6ff' },
    nezha: { element: 'fire', elemColor: '#ff8a2a', slash: '#ffb070', mark: '#ffd36a', nova1: '#fff0b0', nova2: '#ff7a2a', burst: '#ff8a3a', pillar: '#ffd0a0' },
    leizhenzi: { element: 'thunder', elemColor: '#ffe14a', slash: '#fff3a0', mark: '#e8e0ff', nova1: '#ffffff', nova2: '#ffe45a', burst: '#c8e8ff', pillar: '#fff8c8' },
    huangtianhua: { element: 'earth', elemColor: '#9ad88a', slash: '#e8d8a0', mark: '#9ad88a', nova1: '#fff0c0', nova2: '#c8a040', burst: '#e8d8a0', pillar: '#f0e0b0' },
    aobing: { element: 'water', elemColor: '#7ad8ff', slash: '#c8f0ff', mark: '#9ae0ff', nova1: '#ffffff', nova2: '#7ad8ff', burst: '#c8f0ff', pillar: '#e0f8ff' },
    daji: { element: 'fox', elemColor: '#ff5aa0', slash: '#ff9ac0', mark: '#ff7ab0', nova1: '#ffd0e8', nova2: '#ff7ab0', burst: '#ff9ac0', pillar: '#ffd0e8' },
  },
  vfx: { enabled: true, density: 1, size: 1 },
  pixelfx: { enabled: true, scale: 1 }, // 像素動畫特效（pixelfx）：開關、大小倍率 // 粒子技能特效（Kenney Particle Pack）：開關、粒子數量倍率、大小倍率（手機卡頓可調低密度）
  common: { slashOpacity: 0.7, slashLife: 0.18, slashScale: 1, sparkNormal: '#fff0d0', sparkCrit: '#ffd34a', sparkCount: 6, enemyOrb: '#7fc8ff' },
  boss: { main: '#ff7ab0', warn: '#ff3a6a', phase2: '#ff4a6a' },
  camera: { shake: 1, hitstop: 0.04, hitstopCrit: 0.07 },
};
// 第四關「軒轅墳・妖穴」（夜・濃霧）：荒墳林 → 封印碑林（摧毀三座鎮妖碑，碑在殭屍會不斷爬出）→ 墓道 → 墳前祭壇 Boss 九頭雉雞精
// 區域 type：'destroy'＝摧毀 steles；rise＝每隔 every 秒從 GRAVES 爬出 pool 裡的妖（同時最多 max 隻）
export const FS_STAGE4 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 8 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 23], ['bun', 4, -35], ['bun', 0, -56], ['drum', -4, -81], ['bun', 6, -88], ['peach', 4, -101], ['peach', -6, -144], ['drum', 6, -144]],
  roamers: [['jiangshi', -5, 36], ['jiangshi', 6, 30], ['ghost', 0, 22], ['skeleton', -7, 12], ['skeleton', 8, 6], ['jiangshi', 0, -12], ['ghost', -10, -30], ['skeleton', 8, -40], ['skeleton', -5, -70], ['ghost', 6, -80], ['jiangshi', 0, -92], ['skeleton', 4, -104], ['skeleton', -4, -110]],
  areas: [
    { id: 'graves', name: '荒墳林', objective: '擊退爬出墳墓的殭屍', zone: [-8, 52], barrierZ: -8, respawn: [0, 52],
      waves: [
        { at: 'enter', text: '墳土翻動……殭屍爬出來了！', spawns: [['jiangshi', -12, 40], ['jiangshi', 11, 36], ['jiangshi', -14, 26], ['skeleton', 13, 22], ['skeleton', -9, 14], ['ghost', 0, 30]] },
        { at: 'clear', text: '更多殭屍從墳裡爬出！', spawns: [['jiangshi', -12, 40], ['jiangshi', 11, 36], ['skeleton', -14, 26], ['skeleton', 13, 22], ['ghost', -9, 14], ['ghost', 9, 30]] },
        { at: 'clear', text: '殭屍將軍破土而出！', spawns: [['jiangshiElite', 0, 4], ['jiangshi', -8, 0], ['jiangshi', 8, 0]] },
      ] },
    { id: 'steles', name: '封印碑林', type: 'destroy', objective: '摧毀鎮妖封印碑', zone: [-62, -8], barrierZ: -62, respawn: [0, -10],
      steles: [[-12, -26], [13, -34], [0, -52]], rise: { every: 4, max: 9, pool: ['jiangshi', 'jiangshi', 'skeleton', 'ghost'] },
      waves: [
        { at: 'enter', text: '封印碑在吸取陰氣——快打碎它們！', spawns: [['skeleton', -8, -20], ['skeleton', 8, -24], ['ghost', -16, -40], ['ghost', 16, -44]] },
        { at: 'clear', text: '碑林陰氣反撲！', spawns: [['skeleton', -8, -20], ['skeleton', 8, -24], ['jiangshi', -16, -40], ['jiangshi', 16, -44], ['ghostElite', 0, -30]] },
        { at: 'clear', text: '碑碎了，怨氣化成厲鬼！', spawns: [['ghostElite', -6, -48], ['ghostElite', 6, -48], ['skeletonElite', 0, -40], ['jiangshiElite', 0, -56]] },
      ] },
    { id: 'tombway', name: '墓道', objective: '突破墓道的骷髏軍', zone: [-120, -62], barrierZ: -120, respawn: [0, -64],
      waves: [
        { at: 'enter', text: '石翁仲後方湧出骷髏兵！', spawns: [['skeleton', -6, -72], ['skeleton', 6, -74], ['skeleton', -6, -84], ['skeleton', 6, -88], ['ghost', 0, -96], ['jiangshi', 0, -80]] },
        { at: 'clear', text: '墓道深處傳來鐵鍊聲……', spawns: [['skeleton', -6, -72], ['skeleton', 6, -74], ['jiangshi', -6, -84], ['jiangshi', 6, -88], ['skeletonElite', 0, -96], ['ghost', 0, -80]] },
        { at: 'clear', text: '陰風四起，厲鬼穿牆而來！', spawns: [['ghost', -6, -72], ['ghost', 6, -74], ['ghostElite', 0, -84], ['skeleton', -6, -88], ['skeleton', 6, -96]] },
        { at: 'clear', text: '骷髏將與殭屍將軍守住墳門！', spawns: [['skeletonElite', -5, -110], ['jiangshiElite', 5, -110], ['ghostElite', 0, -114], ['skeleton', -3, -104], ['skeleton', 3, -104]] },
      ] },
  ],
  boss: { kind: 'pheasant', pos: [0, -150], trigger: -124, checkpoint: [0, -116] },
};
// 第五關「朝歌・摘星樓」（最終章，烽火夜）：朝歌大街 → 午門廣場（守門 90 秒）→ 九間殿前（中頭目 玉石琵琶精）→ 摘星樓高台 最終 Boss 九尾妖狐・妲己真身（三階段）
// 區域 type：'survive'＝撐過 duration 秒（每 every 秒從 gates 出兵，pool 隨機），之後清掉殘兵；'miniboss'＝清完伏兵後中頭目登場
export const FS_STAGE5 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 7 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 3 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 26], ['bun', 4, -28], ['drum', -4, -80], ['peach', 4, -99], ['peach', -6, -144], ['drum', 6, -144], ['bun', -9, -152]],
  roamers: [['soldier', -4, 42], ['soldier', 4, 38], ['archer', -6, 28], ['fox', 3, 20], ['soldier', -3, 12], ['archer', 6, 6], ['fox', 0, -80], ['soldier', -6, -90], ['soldier', 6, -104]],
  areas: [
    { id: 'street', name: '朝歌大街', objective: '擊退街上的商軍與妖狐', zone: [0, 52], barrierZ: 0, respawn: [0, 54],
      waves: [
        { at: 'enter', text: '紂王的禁軍封鎖了大街！', spawns: [['soldier', -6, 40], ['soldier', 6, 34], ['archer', -8, 24], ['archer', 8, 22], ['fox', -4, 16], ['fox', 4, 14]] },
        { at: 'clear', text: '弓兵隊從城樓上放箭！', spawns: [['archer', -6, 40], ['archer', 6, 34], ['soldier', -8, 24], ['soldier', 8, 22], ['fox', -4, 16], ['fox', 4, 14], ['ironGuard', 0, 28]] },
        { at: 'clear', text: '百夫長率軍增援！', spawns: [['soldierElite', 0, 6], ['soldier', -6, 4], ['soldier', 6, 4], ['archer', 0, 2]] },
      ] },
    { id: 'gate', name: '午門廣場', type: 'survive', objective: '守住午門', zone: [-56, 0], barrierZ: -56, respawn: [0, -6], duration: 90, every: 5,
      gates: [[0, -52], [-28, -40], [28, -40], [-28, -14], [28, -14]], pool: ['soldier', 'soldier', 'archer', 'fox', 'fox', 'ironGuard'], perWave: 3, max: 16,
      waves: [
        { at: 'enter', text: '宮門大開——妖軍蜂擁而出！撐住！', spawns: [['soldier', -6, -40], ['soldier', 6, -40], ['fox', 0, -46], ['archer', -14, -50], ['archer', 14, -50]] },
        { at: 'clear', text: '鐵甲衛壓陣！', spawns: [['ironGuard', -8, -46], ['ironGuard', 8, -46], ['foxElite', 0, -50]] },
      ] },
    { id: 'palace', name: '九間殿前', type: 'miniboss', objective: '擊破九間殿守軍', zone: [-118, -60], barrierZ: -118, respawn: [0, -64],
      miniboss: { kind: 'pipa', name: '玉石琵琶精', pos: [0, -100] },
      waves: [
        { at: 'enter', text: '金水橋上埋伏著狐妖！', spawns: [['fox', -14, -78], ['fox', 14, -78], ['soldier', -6, -86], ['soldier', 6, -86], ['archer', -10, -104], ['archer', 10, -104]] },
        { at: 'clear', text: '狐妖群從殿頂撲下！', spawns: [['fox', -14, -78], ['fox', 14, -78], ['foxElite', -6, -86], ['soldier', 6, -86], ['archer', -10, -104], ['archer', 10, -104]] },
        { at: 'clear', text: '殘兵退守殿前！', spawns: [['soldierElite', -6, -108], ['foxElite', 6, -108], ['archer', 0, -112]] },
      ] },
  ],
  boss: { kind: 'jiuwei', pos: [0, -150], trigger: -124, checkpoint: [0, -116] },
};
// ===== 第二部「封神大劫」：區域可加 hazard（區域內隨機落雷／水柱／劍雨，地面預警圈後爆發）=====
// 第六關「金雞嶺・孔宣」：嶺下營寨 → 糧草營（燒毀 3 輛糧草車，帳篷不斷出兵）→ 嶺上關隘 → 嶺頂 Boss 孔宣（五色神光：要繞背攻擊）
export const FS_STAGE6 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 7 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 3 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 22], ['bun', 4, -35], ['drum', -4, -81], ['peach', 4, -101], ['peach', -6, -144], ['drum', 6, -144], ['bun', -9, -152]],
  roamers: [['soldier', -5, 36], ['archer', 6, 30], ['soldier', 0, 20], ['peacockSpirit', -8, 8], ['soldier', 8, 4], ['archer', -6, -20], ['soldier', 6, -36], ['ironGuard', 0, -84], ['soldier', -4, -100], ['archer', 4, -108]],
  areas: [
    { id: 'camp', name: '嶺下營寨', objective: '攻破營寨', zone: [-8, 52], barrierZ: -8, respawn: [0, 52],
      waves: [
        { at: 'enter', text: '營寨裡的商軍發現我們了！', spawns: [['soldier', -10, 40], ['soldier', 10, 36], ['archer', -12, 24], ['archer', 12, 22], ['peacockSpirit', 0, 28], ['soldier', 0, 14]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['soldier', -10, 40], ['soldier', 10, 36], ['archer', -12, 24], ['archer', 12, 22], ['peacockSpirit', 0, 28], ['soldier', 0, 14], ['soldier', -7.5, 40], ['soldier', -2.5, 14]] }, { at: 'clear', text: '更多商軍從營帳後殺出！', spawns: [['soldier', -10, 40], ['soldier', 10, 36], ['archer', -12, 24], ['archer', 12, 22], ['peacockSpirit', 0, 28], ['soldier', 0, 14]] }, { at: 'clear', text: '孔雀精在營寨上空盤旋！', spawns: [['soldier', -10, 40], ['archer', 10, 36], ['archer', -12, 24], ['peacockSpirit', 12, 22], ['soldier', 0, 28], ['soldier', 0, 14]] },
        { at: 'clear', text: '營中百夫長出陣！', spawns: [['soldierElite', 0, 4], ['ironGuard', -8, 0], ['archer', 8, 0]] },
      ] },
    { id: 'supply', name: '糧草營', type: 'destroy', objective: '燒毀糧草車', zone: [-62, -8], barrierZ: -62, respawn: [0, -10],
      steles: [[-14, -26], [14, -34], [0, -54]], steleType: 'supplyCart', rise: { every: 4, max: 11, pool: ['soldier', 'soldier', 'archer', 'peacockSpirit'], points: [[-24, -20], [24, -28], [-24, -46], [24, -50]] },
      waves: [
        { at: 'enter', text: '燒掉糧草，孔宣的大軍就撐不下去！', spawns: [['soldier', -8, -20], ['soldier', 8, -24], ['archer', -16, -40], ['archer', 16, -44]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['soldier', -8, -20], ['soldier', 8, -24], ['archer', -16, -40], ['archer', 16, -44], ['soldier', -5.5, -20], ['archer', 13.5, -44]] }, { at: 'clear', text: '商軍拚死護住糧草！', spawns: [['soldier', -8, -20], ['archer', 8, -24], ['archer', -16, -40], ['soldier', 16, -44]] },
        { at: 'clear', text: '鐵甲衛前來救火！', spawns: [['ironGuard', -6, -48], ['ironGuard', 6, -48], ['soldierElite', 0, -56]] },
      ] },
    { id: 'pass', name: '嶺上關隘', objective: '突破關隘', zone: [-120, -62], barrierZ: -120, respawn: [0, -64], hazard: { every: 2.6, radius: 2.0, atk: 22, delay: 1.1, kind: 'fire' },
      waves: [
        { at: 'enter', text: '關上的弓手放火箭了！', spawns: [['archer', -8, -74], ['archer', 8, -76], ['soldier', -4, -86], ['soldier', 4, -88], ['peacockSpirit', 0, -96], ['archer', 0, -104]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['archer', -8, -74], ['archer', 8, -76], ['soldier', -4, -86], ['soldier', 4, -88], ['peacockSpirit', 0, -96], ['archer', 0, -104], ['archer', -5.5, -74], ['archer', -2.5, -104]] }, { at: 'clear', text: '火箭如雨，關上援軍不斷！', spawns: [['archer', -8, -74], ['archer', 8, -76], ['soldier', -4, -86], ['soldier', 4, -88], ['peacockSpirit', 0, -96], ['archer', 0, -104]] }, { at: 'clear', text: '孔雀精群俯衝而下！', spawns: [['archer', -8, -74], ['soldier', 8, -76], ['soldier', -4, -86], ['peacockSpirit', 4, -88], ['archer', 0, -96], ['archer', 0, -104]] },
        { at: 'clear', text: '孔宣的親衛守住關門！', spawns: [['soldierElite', -5, -110], ['soldierElite', 5, -110], ['peacockSpirit', -2, -114], ['peacockSpirit', 2, -114]] },
      ] },
  ],
  boss: { kind: 'kongxuan', pos: [0, -150], trigger: -124, checkpoint: [0, -116] },
};
// 第七關「十絕陣・聞太師」：天絕陣（落雷）→ 地烈陣（陣眼）→ 紅水陣（水柱）→ 陣心 Boss 聞仲（場上 4 座陣眼護體）
export const FS_STAGE7 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 6 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 22], ['bun', 4, -26], ['drum', -4, -44], ['peach', -4, -101], ['peach', -6, -146], ['drum', 6, -146]],
  roamers: [['taoist', -5, 34], ['taoistMage', 6, 28], ['taoist', 0, 16], ['thunderSpirit', -8, 4], ['taoist', 8, -18], ['taoistMage', -6, -30], ['formationGolem', 0, -84], ['taoist', -4, -100], ['taoistMage', 4, -106]],
  areas: [
    { id: 'tianjue', name: '天絕陣', objective: '破天絕陣', zone: [-8, 52], barrierZ: -8, respawn: [0, 52], hazard: { every: 2.2, radius: 2.0, atk: 22, delay: 1.0, kind: 'bolt' },
      waves: [
        { at: 'enter', text: '天絕陣——天雷不斷落下！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['thunderSpirit', 0, 28]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['thunderSpirit', 0, 28], ['taoist', -7.5, 40], ['thunderSpirit', -2.5, 28]] }, { at: 'clear', text: '天雷之中，截教弟子再度結陣！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['thunderSpirit', 0, 28]] }, { at: 'clear', text: '雷靈在陣中四散！', spawns: [['taoist', -10, 40], ['taoistMage', 10, 36], ['taoistMage', -12, 24], ['thunderSpirit', 12, 22], ['taoist', 0, 28]] },
        { at: 'clear', text: '秦天君現身守陣！', spawns: [['taoistElite', 0, 4], ['thunderSpirit', -8, 0], ['thunderSpirit', 8, 0]] },
      ] },
    { id: 'dilie', name: '地烈陣', type: 'destroy', objective: '擊碎陣眼', zone: [-62, -8], barrierZ: -62, respawn: [0, -10],
      steles: [[-14, -24], [14, -30], [-12, -50], [12, -54]], steleType: 'eye', rise: { every: 4.5, max: 10, pool: ['taoist', 'taoistMage', 'formationGolem'], points: [[-22, -16], [22, -20], [-22, -44], [22, -46]] },
      waves: [
        { at: 'enter', text: '地烈陣的陣眼在吸取地脈！', spawns: [['taoist', -8, -20], ['taoist', 8, -24], ['formationGolem', 0, -40]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -8, -20], ['taoist', 8, -24], ['formationGolem', 0, -40], ['taoist', -5.5, -20], ['formationGolem', -2.5, -40]] }, { at: 'clear', text: '陣眼震動，陣法傀儡破土而出！', spawns: [['taoist', -8, -20], ['formationGolem', 8, -24], ['taoist', 0, -40]] },
        { at: 'clear', text: '趙天君怒而出陣！', spawns: [['taoistElite', -6, -48], ['taoistElite', 6, -48], ['taoistMage', 0, -56]] },
      ] },
    { id: 'hongshui', name: '紅水陣', objective: '破紅水陣', zone: [-120, -62], barrierZ: -120, respawn: [0, -64], hazard: { every: 2.4, radius: 2.2, atk: 22, delay: 1.1, kind: 'geyser' },
      waves: [
        { at: 'enter', text: '紅水翻湧——別站在預警圈裡！', spawns: [['taoist', -6, -72], ['taoist', 6, -74], ['taoistMage', -8, -86], ['taoistMage', 8, -88], ['formationGolem', 0, -96]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -6, -72], ['taoist', 6, -74], ['taoistMage', -8, -86], ['taoistMage', 8, -88], ['formationGolem', 0, -96], ['taoist', -3.5, -72], ['formationGolem', -2.5, -96]] }, { at: 'clear', text: '紅水中又浮出陣法傀儡！', spawns: [['taoist', -6, -72], ['taoist', 6, -74], ['taoistMage', -8, -86], ['taoistMage', 8, -88], ['formationGolem', 0, -96]] }, { at: 'clear', text: '截教術士重整陣勢！', spawns: [['taoist', -6, -72], ['taoistMage', 6, -74], ['taoistMage', -8, -86], ['formationGolem', 8, -88], ['taoist', 0, -96]] },
        { at: 'clear', text: '王天君守住陣心入口！', spawns: [['taoistElite', -5, -110], ['formationGolem', 5, -110], ['taoistMage', 0, -114]] },
      ] },
  ],
  boss: { kind: 'wenzhong', pos: [0, -152], trigger: -124, checkpoint: [0, -116], eyes: [[-14, -140], [14, -140], [-14, -164], [14, -164]] },
};
// 第八關「九曲黃河陣・三霄娘娘」：黃河渡口 → 黃沙古道（守住 90 秒，沙暴中出兵）→ 九曲燈陣（熄滅 4 座燈台）→ 陣中 Boss 三霄（三位同時）
export const FS_STAGE8 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 6 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 22], ['bun', 4, -26], ['drum', -4, -44], ['peach', -2, -101], ['peach', -6, -144], ['drum', 6, -144]],
  roamers: [['riverCrab', -6, 34], ['taoist', 6, 28], ['fairyMaid', 0, 18], ['taoist', -8, 6], ['sandGolem', 8, -20], ['fairyMaid', -6, -34], ['taoist', 0, -84], ['fairyMaid', 4, -104]],
  areas: [
    { id: 'ferry', name: '黃河渡口', objective: '擊退渡口的妖兵', zone: [-8, 52], barrierZ: -8, respawn: [0, 52], hazard: { every: 3, radius: 2.2, atk: 20, delay: 1.1, kind: 'geyser' },
      waves: [
        { at: 'enter', text: '黃河裡爬出蟹妖！', spawns: [['riverCrab', -10, 40], ['riverCrab', 10, 34], ['taoist', -12, 24], ['taoist', 12, 22], ['fairyMaid', 0, 28]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['riverCrab', -10, 40], ['riverCrab', 10, 34], ['taoist', -12, 24], ['taoist', 12, 22], ['fairyMaid', 0, 28], ['riverCrab', -7.5, 40], ['fairyMaid', -2.5, 28]] }, { at: 'clear', text: '渡口的蟹妖越來越多！', spawns: [['riverCrab', -10, 40], ['riverCrab', 10, 34], ['taoist', -12, 24], ['taoist', 12, 22], ['fairyMaid', 0, 28]] }, { at: 'clear', text: '侍女們召來更多援軍！', spawns: [['riverCrab', -10, 40], ['taoist', 10, 34], ['taoist', -12, 24], ['fairyMaid', 12, 22], ['riverCrab', 0, 28]] },
        { at: 'clear', text: '三霄的侍女們來了！', spawns: [['fairyMaid', -6, 4], ['fairyMaid', 6, 4], ['taoistElite', 0, 0]] },
      ] },
    { id: 'desert', name: '黃沙古道', type: 'survive', objective: '在沙暴中撐住', zone: [-62, -8], barrierZ: -62, respawn: [0, -10], duration: 90, every: 5,
      gates: [[0, -58], [-26, -46], [26, -46], [-26, -18], [26, -18]], pool: ['taoist', 'taoist', 'fairyMaid', 'sandGolem', 'riverCrab'], perWave: 3, max: 14, hazard: { every: 3.2, radius: 2.4, atk: 20, delay: 1.2, kind: 'sand' },
      waves: [ { at: 'enter', text: '沙暴來了——撐到風停！', spawns: [['taoist', -6, -40], ['taoist', 6, -40], ['sandGolem', 0, -50]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -6, -40], ['taoist', 6, -40], ['sandGolem', 0, -50], ['taoist', -3.5, -40], ['sandGolem', -2.5, -50]] }, { at: 'clear', text: '沙暴未停，妖兵源源不絕！', spawns: [['taoist', -6, -40], ['sandGolem', 6, -40], ['taoist', 0, -50]] }, { at: 'clear', text: '黃沙力士從沙丘下站起！', spawns: [['sandGolem', -8, -46], ['sandGolem', 8, -46]] } ] },
    { id: 'lamps', name: '九曲燈陣', type: 'destroy', objective: '熄滅九曲燈台', zone: [-120, -62], barrierZ: -120, respawn: [0, -64],
      steles: [[-12, -76], [12, -84], [-12, -98], [12, -106]], steleType: 'lamp', rise: { every: 4.5, max: 10, pool: ['fairyMaid', 'taoist', 'taoistMage'], points: [[-20, -72], [20, -80], [-20, -102], [20, -110]] },
      waves: [ { at: 'enter', text: '燈台一亮，陣法就源源不絕！', spawns: [['taoistMage', -6, -80], ['taoistMage', 6, -90], ['taoist', 0, -100]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoistMage', -6, -80], ['taoistMage', 6, -90], ['taoist', 0, -100], ['taoistMage', -3.5, -80], ['taoist', -2.5, -100]] }, { at: 'clear', text: '燈火搖曳，術士們拚死護燈！', spawns: [['taoistMage', -6, -80], ['taoist', 6, -90], ['taoistMage', 0, -100]] }, { at: 'clear', text: '燈滅了，陣中的侍女全衝出來！', spawns: [['fairyMaid', -6, -110], ['fairyMaid', 6, -110], ['taoistElite', 0, -114]] } ] },
  ],
  boss: { kind: ['yunxiao', 'qiongxiao', 'bixiao'], pos: [0, -150], trigger: -124, checkpoint: [0, -116] },
};
// 第九關「誅仙陣」：誅仙門（劍雨）→ 戮仙門（中頭目 多寶道人）→ 陷仙門（擊碎劍陣陣眼）→ 陣心 Boss 誅仙四劍（四劍同時，各守一方）
export const FS_STAGE9 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 5 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 22], ['drum', -4, -44], ['peach', -4, -101], ['peach', -6, -146], ['drum', 6, -146]],
  roamers: [['swordSpirit', -5, 34], ['taoist', 6, 28], ['swordSpirit', 0, 16], ['taoistMage', -8, 4], ['swordSpirit', 8, -18], ['taoist', 0, -84], ['swordSpirit', -4, -100]],
  areas: [
    { id: 'zhumen', name: '誅仙門', objective: '穿過劍雨', zone: [-8, 52], barrierZ: -8, respawn: [0, 52], hazard: { every: 1.8, radius: 1.8, atk: 22, delay: 1.0, kind: 'sword' },
      waves: [
        { at: 'enter', text: '劍氣從天而降！', spawns: [['swordSpirit', -10, 40], ['swordSpirit', 10, 36], ['taoist', -12, 24], ['taoist', 12, 22], ['taoistMage', 0, 28]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['swordSpirit', -10, 40], ['swordSpirit', 10, 36], ['taoist', -12, 24], ['taoist', 12, 22], ['taoistMage', 0, 28], ['swordSpirit', -7.5, 40], ['taoistMage', -2.5, 28]] }, { at: 'clear', text: '劍雨更密了！', spawns: [['swordSpirit', -10, 40], ['swordSpirit', 10, 36], ['taoist', -12, 24], ['taoist', 12, 22], ['taoistMage', 0, 28]] }, { at: 'clear', text: '截教弟子駕劍殺來！', spawns: [['swordSpirit', -10, 40], ['taoist', 10, 36], ['taoist', -12, 24], ['taoistMage', 12, 22], ['swordSpirit', 0, 28]] },
        { at: 'clear', text: '誅仙劍魄成形！', spawns: [['swordSpiritElite', 0, 4], ['swordSpirit', -8, 0], ['swordSpirit', 8, 0]] },
      ] },
    { id: 'lumen', name: '戮仙門', type: 'miniboss', objective: '擊破戮仙門守軍', zone: [-62, -8], barrierZ: -62, respawn: [0, -10],
      miniboss: { kind: 'duobao', name: '多寶道人', pos: [0, -46] },
      waves: [ { at: 'enter', text: '截教弟子擋在戮仙門前！', spawns: [['taoist', -8, -20], ['taoist', 8, -24], ['taoistMage', -14, -40], ['taoistMage', 14, -44], ['swordSpirit', 0, -30]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -8, -20], ['taoist', 8, -24], ['taoistMage', -14, -40], ['taoistMage', 14, -44], ['swordSpirit', 0, -30], ['taoist', -5.5, -20], ['swordSpirit', -2.5, -30]] }, { at: 'clear', text: '戮仙門後殺聲震天！', spawns: [['taoist', -8, -20], ['taoistMage', 8, -24], ['taoistMage', -14, -40], ['swordSpirit', 14, -44], ['taoist', 0, -30]] }, { at: 'clear', text: '殘兵退守！', spawns: [['taoistElite', -6, -52], ['swordSpiritElite', 6, -52]] } ] },
    { id: 'xianmen', name: '陷仙門', type: 'destroy', objective: '擊碎劍陣陣眼', zone: [-120, -62], barrierZ: -120, respawn: [0, -64], hazard: { every: 2.6, radius: 1.8, atk: 22, delay: 1.0, kind: 'sword' },
      steles: [[-12, -78], [12, -86], [0, -104]], steleType: 'eye', rise: { every: 4, max: 10, pool: ['swordSpirit', 'swordSpirit', 'taoist'], points: [[-20, -72], [20, -80], [-20, -100], [20, -108]] },
      waves: [ { at: 'enter', text: '陣眼在驅動劍陣——打碎它們！', spawns: [['swordSpirit', -6, -80], ['swordSpirit', 6, -90], ['taoistElite', 0, -96]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['swordSpirit', -6, -80], ['swordSpirit', 6, -90], ['taoistElite', 0, -96], ['swordSpirit', -3.5, -80], ['taoistElite', -2.5, -96]] }, { at: 'clear', text: '陣眼裂開，劍魄四散！', spawns: [['swordSpirit', -6, -80], ['taoistElite', 6, -90], ['swordSpirit', 0, -96]] }, { at: 'clear', text: '劍陣失控，劍魄暴走！', spawns: [['swordSpiritElite', -6, -110], ['swordSpiritElite', 6, -110]] } ] },
  ],
  boss: { kind: ['zhuxian', 'luxian', 'xianxian', 'juexian'], pos: [0, -152], trigger: -124, checkpoint: [0, -116], spots: [[-12, -140], [12, -140], [-12, -164], [12, -164]] },
};
// 第十關「封神台・通天教主」（第二部最終章）：南天門 → 雲海天橋（守住 105 秒）→ 封神台前（中頭目 金靈聖母）→ 封神台頂 最終 Boss 通天教主（三階段）
export const FS_STAGE10 = {
  // 補血食物（world/Food.js）：[種類, x, z]；共 5 個（前面關卡多、後面少：第 1 關 10 個 → 第 10 關 5 個），沿主路兩側（走過去一定看得到），其中 2 個在 Boss 場地進場那側。包子 30%、烤雞腿 45%、仙桃 60%
  food: [['bun', -4, 32], ['bun', -4, -26], ['drum', -4, -81], ['peach', -6, -144], ['drum', 6, -144]],
  roamers: [['taoistElite', 0, 30], ['swordSpirit', -6, 20], ['swordSpirit', 6, 20], ['taoistMage', -8, 6], ['heavenGolem', 0, -20], ['taoist', -6, -84], ['taoist', 6, -100]],
  areas: [
    { id: 'nantian', name: '南天門', objective: '奪回南天門', zone: [-8, 52], barrierZ: -8, respawn: [0, 52],
      waves: [
        { at: 'enter', text: '截教大軍佔領了南天門！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['swordSpirit', -4, 28], ['swordSpirit', 4, 28]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['swordSpirit', -4, 28], ['swordSpirit', 4, 28], ['taoist', -7.5, 40], ['swordSpirit', 1.5, 28]] }, { at: 'clear', text: '天兵叛將從雲端殺出！', spawns: [['taoist', -10, 40], ['taoist', 10, 36], ['taoistMage', -12, 24], ['taoistMage', 12, 22], ['swordSpirit', -4, 28], ['swordSpirit', 4, 28]] }, { at: 'clear', text: '劍魄在南天門前聚集！', spawns: [['taoist', -10, 40], ['taoistMage', 10, 36], ['taoistMage', -12, 24], ['swordSpirit', 12, 22], ['swordSpirit', -4, 28], ['taoist', 4, 28]] },
        { at: 'clear', text: '金甲力士壓陣！', spawns: [['heavenGolem', -6, 4], ['heavenGolem', 6, 4], ['taoistElite', 0, 0]] },
      ] },
    { id: 'bridge', name: '雲海天橋', type: 'survive', objective: '守住天橋', zone: [-62, -8], barrierZ: -62, respawn: [0, -10], duration: 105, every: 4.5,
      gates: [[0, -58], [-20, -46], [20, -46], [-20, -18], [20, -18]], pool: ['taoist', 'taoistMage', 'swordSpirit', 'swordSpirit', 'heavenGolem', 'taoistElite'], perWave: 3, max: 15, hazard: { every: 3, radius: 2.2, atk: 24, delay: 1.1, kind: 'light' },
      waves: [ { at: 'enter', text: '萬仙陣的殘部從雲海湧來！撐住一分四十五秒！', spawns: [['swordSpirit', -6, -40], ['swordSpirit', 6, -40], ['taoistElite', 0, -50]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['swordSpirit', -6, -40], ['swordSpirit', 6, -40], ['taoistElite', 0, -50], ['swordSpirit', -3.5, -40], ['taoistElite', -2.5, -50]] }, { at: 'clear', text: '雲海翻湧，援軍不斷！', spawns: [['swordSpirit', -6, -40], ['taoistElite', 6, -40], ['swordSpirit', 0, -50]] }, { at: 'clear', text: '最後一波！', spawns: [['heavenGolem', -8, -46], ['heavenGolem', 8, -46], ['swordSpiritElite', 0, -52]] } ] },
    { id: 'altar', name: '封神台前', type: 'miniboss', objective: '擊破封神台守軍', zone: [-120, -62], barrierZ: -120, respawn: [0, -64],
      miniboss: { kind: 'jinling', name: '金靈聖母', pos: [0, -98] },
      waves: [ { at: 'enter', text: '封神台前，截教精銳列陣以待！', spawns: [['taoistElite', -8, -78], ['taoistElite', 8, -78], ['taoistMage', -12, -94], ['taoistMage', 12, -94], ['swordSpiritElite', 0, -104]] }, { at: 'clear', text: '妖兵大軍再次湧上！', spawns: [['taoistElite', -8, -78], ['taoistElite', 8, -78], ['taoistMage', -12, -94], ['taoistMage', 12, -94], ['swordSpiritElite', 0, -104], ['taoistElite', -5.5, -78], ['swordSpiritElite', -2.5, -104]] }, { at: 'clear', text: '金靈聖母的弟子列陣以待！', spawns: [['taoistElite', -8, -78], ['taoistMage', 8, -78], ['taoistMage', -12, -94], ['swordSpiritElite', 12, -94], ['taoistElite', 0, -104]] }, { at: 'clear', text: '封神台的結界開始崩解！', spawns: [['heavenGolem', -6, -110], ['swordSpiritElite', 6, -110]] } ] },
  ],
  boss: { kind: 'tongtian', pos: [0, -150], trigger: -124, checkpoint: [0, -116] },
};
// ---- 測試開關（GM 編輯器可改）----
// 神魂規則（GM 編輯器「神魂規則」可調）：神魂跨關累積。
// unit＝1 單位（＝1 顆回魂丹）；神化扣 1 單位、獸神化扣 superMul 單位、死亡扣 deathMul 單位；死亡時神魂不足 1 單位＝真正陣亡（神魂耗盡）。
// 獸神化冷卻＝神化冷卻 × superCdMul。gain：打擊敵人慢慢累積——每隻敵人神魂＝體力÷hpPerSoul（Boss、中頭目用 bossHpPerSoul）×（1＋stageBonus×(關卡−1)），
// 打掉多少比例的體力就拿多少比例；過關獎勵＝clear＋clearPerStage×(關卡−1)。
// coopHpAdd：連線時每多 1 位玩家，妖怪與 Boss 體力 +60%（2 人 1.6 倍、3 人 2.2 倍、4 人 2.8 倍）。retryMin：神魂耗盡後重新挑戰至少給幾點（避免卡關）。
export const FS_RULES = { unit: 40, start: 120, superMul: 2, deathMul: 1, superCdMul: 1.75, retryMin: 40, coopHpAdd: 0.6, gain: { hpPerSoul: 75, bossHpPerSoul: 120, stageBonus: 0.05, clear: 40, clearPerStage: 10 } };
export const FS_TEST = { unlockAll: false, awakenAll: true }; // awakenAll：全解鎖時是否也全部覺醒獸神化 // true：角色選擇顯示全部角色（哪吒、雷震子測試用）；正式版改 false，依關卡解鎖
export const hex = (c) => (typeof c === 'number' ? c : parseInt(String(c).replace('#', ''), 16) || 0xffffff);

// ---- 角色動作對照（GM 編輯器可改）：遊戲動作 → GLB 動畫片段＋播放速度。default 套用到所有模型，個別模型可覆寫 ----
// 奔跑／突進／閃避用加速的 Walk：模型內建 Run 是後仰屈膝的跳步，看起來不自然（GM 編輯器可改回 Run）
// 主角三段普攻各自的動作（tools/boss-anim.mjs 產生的 Combo1～3）；hit＝動作中出手結束的秒數，用來對齊招式判定時間
const COMBO_ANIM = { combo1: { clip: 'Combo1', speed: 1, hit: 0.23 }, combo2: { clip: 'Combo2', speed: 1, hit: 0.25 }, combo3: { clip: 'Combo3', speed: 1, hit: 0.32 } };
const BEAST_ANIM = { run: { clip: 'Run', speed: 1 }, skill: { clip: 'Cast', speed: 1.2 }, spin: { clip: 'TailWhip', speed: 1.3 }, dash: { clip: 'Run', speed: 1.7 }, dodge: { clip: 'Run', speed: 1.8 }, transform: { clip: 'Howl', speed: 1 } };
export const FS_ANIM = {
  default: {
    idle: { clip: 'Idle', speed: 1 }, walk: { clip: 'Walk', speed: 1 }, run: { clip: 'Walk', speed: 1.8 }, jump: { clip: 'Jump', speed: 1.5 },
    attack: { clip: 'Attack', speed: 1 }, skill: { clip: 'Attack', speed: 1 }, spin: { clip: 'Attack', speed: 1.6 }, dash: { clip: 'Walk', speed: 2.6 },
    dodge: { clip: 'Walk', speed: 2.4 }, hurt: { clip: 'Hit', speed: 1.4 }, death: { clip: 'Death', speed: 1 }, transform: { clip: 'Attack', speed: 0.9 },
  },
  // 第 6～10 關 Boss（tools/boss-anim.mjs 產生的動作）：mv_<招式> 對應每個招式的動作
  ...Object.fromEntries(['kongxuan_boss', 'kongxuan_s2', 'wenzhong_boss', 'wenzhong_s2', 'yunxiao_boss', 'qiongxiao_boss', 'bixiao_boss', 'jinling_boss', 'duobao_boss', 'tongtian_boss', 'tongtian_s2', 'pipa_boss'].map((id) => [id, {
    idle: { clip: 'Idle', speed: 1 }, walk: { clip: 'Walk', speed: 1 }, run: { clip: 'Run', speed: 1 }, dash: { clip: 'Run', speed: 1.6 }, attack: { clip: 'Attack', speed: 1 }, skill: { clip: 'Cast', speed: 1 },
    hurt: { clip: 'Hit', speed: 1.2 }, death: { clip: 'Death', speed: 1 }, mv_claw: { clip: 'Attack', speed: 1 }, mv_charge: { clip: 'Run', speed: 1.4 }, mv_orbs: { clip: 'Cast', speed: 1 }, mv_storm: { clip: 'Cast', speed: 0.9 }, mv_spouts: { clip: 'Attack2', speed: 1 },
  }])),
  // 獸神化獸形：施法 Cast、甩尾 TailWhip、變身吼叫 Howl
  yangjian_s: { ...BEAST_ANIM, ...COMBO_ANIM }, nezha_s: BEAST_ANIM, aobing_s: { hover: true, idle: { clip: 'Idle', speed: 1 }, walk: { clip: 'Idle', speed: 1 }, run: { clip: 'Idle', speed: 1 }, dash: { clip: 'Idle', speed: 1 }, dodge: { clip: 'Idle', speed: 1 }, jump: { clip: 'Idle', speed: 1 }, /* 使用者要求：移動時只播待機動作，不左右擺動 */ attack: { clip: 'Fly', speed: 1.7 }, hurt: { clip: 'Fly', speed: 1.5 }, skill: { clip: 'Fly', speed: 1.5 }, spin: { clip: 'TailWhip', speed: 1.3 }, transform: { clip: 'Fly', speed: 1.2 } }, // 獸神化敖丙：飛龍，除了甩尾以外全部用 Fly（Attack／Hit／Cast／Howl 都是四腳著地的姿勢，不用）
  huangtianhua_s: BEAST_ANIM,
  // 獸神化妲己：玩家獸形＋第五關頭目九尾妖狐共用；mv_*＝頭目招式對應的動作（玩家不會用到）
  daji_s: { ...BEAST_ANIM, mv_claw: { clip: 'Attack', speed: 1 }, mv_storm: { clip: 'TailWhip', speed: 1 }, mv_orbs: { clip: 'Cast', speed: 1.2 }, mv_spouts: { clip: 'Cast', speed: 1 }, mv_charge: { clip: 'Run', speed: 1.6 } }, // （修正：這行原本接在上面註解後面，被當成註解而沒生效）
  leizhenzi_s: { hover: true, idle: { clip: 'Fly', speed: 1 }, walk: { clip: 'Fly', speed: 1 }, run: { clip: 'Fly', speed: 1 }, dash: { clip: 'Fly', speed: 1 }, dodge: { clip: 'Fly', speed: 1 }, jump: { clip: 'Fly', speed: 1 }, /* 使用者要求：移動時也只播飛行待機動作，不走路、不擺動 */ skill: { clip: 'Thunder', speed: 1.4 }, spin: { clip: 'Attack', speed: 1.3 }, transform: { clip: 'Thunder', speed: 1 } }, // 獸神化雷震子：一直飛
  yangjian_h: { ...COMBO_ANIM }, yangjian_d: { ...COMBO_ANIM }, daji_h: {}, daji_d: {}, nezha_h: {}, nezha_d: { ring: { clip: 'RingThrow', speed: 1.3 } }, xiaotian: {}, kui_boss: {}, pheasant_boss: {}, huangtianhua_h: {}, huangtianhua_d: {}, leizhenzi_h: { jump: { clip: 'Fly', speed: 1.2 } }, leizhenzi_d: { jump: { clip: 'Fly', speed: 1.2 } }, aobing_h: {}, aobing_d: { jump: { clip: 'Fly', speed: 1.2 } }, // 雷震子跳躍用雷翼飛行
};
