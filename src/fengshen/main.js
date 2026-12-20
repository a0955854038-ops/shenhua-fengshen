// 《神話封神》入口：角色選擇（楊戩／妲己，GLB 模型）→ 第一關劇情「妖亂村口」（村民求救 → 挺身而出 → Boss 神化妲己）
// ?mode=sandbox：舊版自由測試場景（33 隻妖獸，自動測試用）；?soul=daji 指定角色；?start=1 跳過選角直接開始
// 不 import《機甲前線》的 Game／World／config／存檔模組；底層（渲染、輸入、鏡頭、畫質）用 src/shared。
import * as THREE from 'three';
import { enhanceWorld } from './world/Terrain.js';
import { loadSettings } from './storage.js';
import { createRenderer, applyPixelRatio, isTouchDevice, bindResize } from '../shared/render/renderer.js';
import { InputCore } from '../shared/input/InputCore.js';
import { FollowCamera } from '../shared/camera/FollowCamera.js';
import { addTrauma, applyShake } from '../shared/camera/shake.js';
import { QualityGovernor } from '../shared/perf/QualityGovernor.js';
import { FpsMeter } from '../shared/perf/FpsMeter.js';
import { AncientVillage, SPAWN } from './world/AncientVillage.js';
import { VillageHD } from './world/VillageHD.js';
import { Pipeline } from './render/Pipeline.js';
import { loadManifest } from './render/Materials.js';
import { ArtPanel } from './render/ArtPanel.js';
loadManifest(); // Poly Haven 素材清單（有放素材才會用到）
import { Companion } from './entities/Companion.js';
import { Coop } from './net/Coop.js';
import { Hero } from './entities/Hero.js';
import { ShenHun } from './transformation/ShenHun.js';
import { SOULS, PLAYABLE } from './souls/SoulCatalog.js';
import { preloadModels, makeView, MODELS, loadModel } from './entities/CharacterModels.js';
import { saveSettings, load, save, KEYS } from './storage.js';
import { setupSaveBackup } from './ui/SaveBackup.js';
import { startLore } from './ui/BootLore.js';
import { BeastRuntime } from './souls/BeastForms.js';
import { terrainMaterialPBR, loadTerrainPH } from './world/TerrainPBR.js';
import { applyAdmin, watchAdmin } from './admin.js';
import { Bgm } from './audio/Bgm.js';
import { Demon } from './entities/Demon.js';
import { Combat, CombatFx } from './combat/Combat.js';
import { FS_RULES, FS_SPAWNS, FS_STAGE1, FS_STAGE2, FS_STAGE3, FS_STAGE4, FS_STAGE5, FS_STAGE6, FS_STAGE7, FS_STAGE8, FS_STAGE9, FS_STAGE10, FS_BOSS, FS_FX, FS_PLAYER, FS_ANIM, FS_TEST, hex } from './config.js';
// 關卡：地圖、劇情、關卡資料、解鎖條件（通過前一關）
const STAGES = {
  stage1: { name: '第一關・妖亂村口', World: AncientVillage, loadStory: () => import('./story/Stage1.js').then((m) => m.Stage1), cfg: FS_STAGE1, clear: '九尾天狐的妖氣散去，村子恢復了平靜。', next: 'stage2' },
  stage2: { name: '第二關・東海龍威', loadWorld: () => import('./world/EastSeaCoast.js').then((m) => m.EastSeaCoast), loadStory: () => import('./story/Stage2.js').then((m) => m.Stage2), cfg: FS_STAGE2, req: 'stage1', clear: '敖丙退回東海，陳塘關的百姓終於可以安心出海。', next: 'stage3' },
  stage3: { name: '第三關・燕山雷鳴', loadWorld: () => import('./world/YanMountain.js').then((m) => m.YanMountain), loadStory: () => import('./story/Stage3.js').then((m) => m.Stage3), cfg: FS_STAGE3, req: 'stage2', clear: '雷獸夔恢復平靜，燕山的雷雨終於停了。', next: 'stage4' },
  stage4: { name: '第四關・軒轅妖穴', loadWorld: () => import('./world/XuanyuanTomb.js').then((m) => m.XuanyuanTomb), loadStory: () => import('./story/Stage4.js').then((m) => m.Stage4), cfg: FS_STAGE4, req: 'stage3', clear: '九頭雉雞精伏誅，軒轅墳的妖霧散去——妲己的去向也查清了：朝歌。', next: 'stage5' },
  stage5: { name: '第五關・朝歌摘星樓', loadWorld: () => import('./world/Zhaoge.js').then((m) => m.Zhaoge), loadStory: () => import('./story/Stage5.js').then((m) => m.Stage5), cfg: FS_STAGE5, req: 'stage4', clear: '九尾妖狐伏誅，朝歌的烽火熄滅，天終於亮了。——《神話封神》第一部 完', next: 'stage6' },
  stage6: { name: '第六關・金雞嶺', loadWorld: () => import('./world/GoldenRidge.js').then((m) => m.GoldenRidge), loadStory: () => import('./story/Stage6.js').then((m) => m.Stage6), cfg: FS_STAGE6, req: 'stage5', clear: '孔宣化作孔雀遠去，金雞嶺的商軍潰散。', next: 'stage7' },
  stage7: { name: '第七關・十絕陣', loadWorld: () => import('./world/TenFormations.js').then((m) => m.TenFormations), loadStory: () => import('./story/Stage7.js').then((m) => m.Stage7), cfg: FS_STAGE7, req: 'stage6', clear: '十絕陣破，聞太師殉國。', next: 'stage8' },
  stage8: { name: '第八關・九曲黃河陣', loadWorld: () => import('./world/YellowRiver.js').then((m) => m.YellowRiver), loadStory: () => import('./story/Stage8.js').then((m) => m.Stage8), cfg: FS_STAGE8, req: 'stage7', clear: '三霄娘娘魂歸封神台，黃河恢復了本來的顏色。', next: 'stage9' },
  stage9: { name: '第九關・誅仙陣', loadWorld: () => import('./world/ZhuxianFormation.js').then((m) => m.ZhuxianFormation), loadStory: () => import('./story/Stage9.js').then((m) => m.Stage9), cfg: FS_STAGE9, req: 'stage8', clear: '誅仙四劍歸於沉寂，誅仙陣破。', next: 'stage10' },
  stage10: { name: '第十關・封神台', loadWorld: () => import('./world/FengshenAltar.js').then((m) => m.FengshenAltar), loadStory: () => import('./story/Stage10.js').then((m) => m.Stage10), cfg: FS_STAGE10, req: 'stage9', clear: '通天教主敗北，三百六十五位正神各歸其位，封神大劫終結。——《神話封神》第二部 完' },
};
import { BGM_CONFIG } from './audio/Bgm.js';
import { Analytics } from './net/Analytics.js';
import { FoodField } from './world/Food.js';

// ---- 手機除錯面板：攔截錯誤訊息，畫面沒有東西時自動顯示（點右上 FPS 也可開關）----
const DIAG = { errors: [] };
const DEBUG_UI = /[?&]debug=1/.test(location.search); // 正式版：不顯示 FPS 與除錯面板（網址加 ?debug=1 才顯示）
if (DEBUG_UI) document.documentElement.classList.add('debugui');
const pushErr = (m) => { DIAG.errors.push(String(m).slice(0, 300)); if (DIAG.errors.length > 8) DIAG.errors.shift(); };
addEventListener('error', (e) => pushErr('error: ' + (e.message || e)));
addEventListener('unhandledrejection', (e) => pushErr('promise: ' + (e.reason && e.reason.message || e.reason)));
for (const k of ['error', 'warn']) { const o = console[k].bind(console); console[k] = (...a) => { pushErr(k + ': ' + a.map((x) => (x && x.message) || String(x)).join(' ')); o(...a); }; }
const QUALITY = { low: { pixelRatio: 1 }, medium: { pixelRatio: 1.5 }, high: { pixelRatio: 2 } };
const STEP = 1 / 60; // 固定時間步：戰鬥邏輯 60Hz，畫面每幀渲染
const $ = (id) => document.getElementById(id);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

class FsGame {
  constructor() {
    this.settings = loadSettings(); this.isMobile = isTouchDevice();
    if (this.isMobile) document.body.classList.add('touch');
    this.renderer = createRenderer($('app'), { mobile: this.isMobile });
    this.qName = this.settings.quality !== 'auto' && QUALITY[this.settings.quality] ? this.settings.quality : (this.isMobile ? 'low' : 'medium');
    applyPixelRatio(this.renderer, QUALITY[this.qName].pixelRatio, this.isMobile);
    this.qGov = new QualityGovernor({ target: this.isMobile ? 30 : 60, mobile: this.isMobile }); this.meter = new FpsMeter();
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 300);
    bindResize(this.renderer, this.camera);
    this.pipe = new Pipeline(this.renderer, this.scene, this.camera, { quality: this.qName, mobile: this.isMobile }); // 正式渲染管線（HD 關卡使用）
    const Q0 = new URLSearchParams(location.search), qs = 'stage' + (Q0.get('stage') || '');
    this.stageId = Q0.get('mode') === 'sandbox' ? 'stage1' : STAGES[qs] && this.stageUnlocked(qs) ? qs : this.nextPlayStage(); // 預設＝存檔進度的下一關（N+1）
    this.world = this.makeWorld(STAGES.stage1); // 選單背景（第一關村子）；其他關卡的地圖進關時才下載
    this.fx = new CombatFx(this.scene, this.camera); this.fx.volume = this.settings.volume / 100;
    this.combat = new Combat(this.scene, this.fx, this);
    this.artPanel = new ArtPanel(this); // F9：美術參數調整、慢速戰鬥測試
    this.coop = new Coop(this); // 四人連線
    this.stats = new Analytics(); // 匿名遊玩統計（在線人數、遊玩時間、每關停留）→ 後台 /stats.html
    const Q = new URLSearchParams(location.search);
    this.mode = Q.get('mode') === 'sandbox' ? 'sandbox' : 'select'; this.story = null;
    const ok = (id) => PLAYABLE.includes(id) && this.isUnlocked(id);
    const sid = ok(Q.get('soul')) ? Q.get('soul') : ok(this.settings.lastSoul) ? this.settings.lastSoul : 'yangjian';
    this.soul = SOULS[sid]; this.hero = new Hero(this.scene, this.world.spawn, this.soul); this.hero.tf.awakened = this.isAwakened(this.soul.id); this.hero.hidden = true; this.hero.obj.visible = false; // GLB 載入完成前不顯示舊的方塊替代人物
    // 鏡頭（同《機甲前線》）：可旋轉、縮放；神化時自動拉遠
    this.cam = new FollowCamera(this.camera, { dist: 9.5, pitch: 0.42, yaw: 0, lookHeight: 1.4, minDist: 5, maxDist: 24 });
    this.cam.target.copy(this.world.spawn); this._camBig = false;
    this.input = new InputCore(this.renderer.domElement);
    this.lockRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    this.lockRing.rotation.x = -Math.PI / 2; this.lockRing.visible = false; this.scene.add(this.lockRing);
    this.beast = new BeastRuntime(this);
    this.enemies = []; this.spawnEnemies();
    document.body.classList.toggle('menu', this.mode === 'select');
    // GLB 角色模型：全部預先載入（約 12MB），完成前先用自製程序化模型
    // 先載入劇情需要的（村民、妲己）＋目前角色；其他角色選到時才載入
    this.modelOk = {}; this.modelsReady = this.bootLoad().then((ok) => { this.modelOk = ok; $('selStart').disabled = false; return this.applyHeroModels(); });
    if (this.mode === 'select') this.buildSelect();
    if (this.stageId !== 'stage1' && this.mode === 'select') this.useWorld(this.stageId).then(() => { if (this.mode !== 'select') return; this.spawnEnemies(); this.hero.spawn.copy(this.world.spawn); this.hero.reset(); this.cam.target.copy(this.world.spawn); });
    if (Q.get('start') === '1') this.modelsReady.then(() => this.startStory());
    if (Q.get('room')) this.modelsReady.then(async () => { $('coop').style.display = 'flex'; $('coopCode').value = Q.get('room').toUpperCase(); if (await this.coop.join(Q.get('room'))) $('coopRoomCode').textContent = this.coop.code.toUpperCase(); }); // 網址帶 ?room=房號：直接進房
    this.lock = null; this.paused = false; this.hitstop = 0; this.time = 0; this.acc = 0; this.comboN = 0; this.comboT = 0; this.prevMouse = false; this.wasLocked = false;
    this.bindUi(); this.refreshSkillNames(); this.last = performance.now();
    if (/[?&]safe=1/.test(location.search) || (() => { try { return localStorage.getItem('fengshen.safe') === '1'; } catch (e) { return false; } })()) setTimeout(() => this.setSafeMode(true), 0); requestAnimationFrame((t) => this.loop(t));
  }
  // 地形細節密度：低畫質（手機）較少草叢；網址 ?terrain=0 關閉（比較效能用）
  terrainOpts() { let v = (location.search.match(/[?&]terrain=([\d.]+)/) || [])[1]; if (v == null) { try { v = localStorage.getItem('fengshen.terrain'); } catch (e) { /* 無痕 */ } } return { density: v != null ? +v : this.qName === 'low' ? 0.35 : this.qName === 'medium' ? 0.7 : 1 }; }
  // 開場讀取畫面：先把所有角色、片頭曲、各關資料、目前這一關的 Boss 與音樂讀好再進遊戲；其他關卡的 Boss、音樂之後在背景慢慢下載
  // 存檔進度 N（已通關的最高關卡編號，不看測試用全解鎖）→ 下一關 N+1
  progressN() { const p = load(KEYS.progress, {}); let n = 0; for (const k of Object.keys(STAGES)) { const m = +k.slice(5); if (p[k] && p[k].cleared && m > n) n = m; } return n; }
  nextPlayStage() { const k = 'stage' + Math.min(this.progressN() + 1, Object.keys(STAGES).length); return STAGES[k] ? k : 'stage1'; }
  // 某一關會用到的模型：Boss、劇情 NPC、已加入的同行夥伴（凡身）
  stageModels(key) {
    const S = STAGES[key], n = +key.slice(5), ids = new Set(['villager_m', 'villager_f']), B = S.cfg && S.cfg.boss;
    for (const k of [].concat(B && B.kind || [])) { const T = FS_BOSS[k]; if (T && T.model) ids.add(T.model); }
    { const txt = JSON.stringify(S.cfg || {}); for (const [k, T] of Object.entries(FS_BOSS)) if (T.model && txt.includes(`'${k}'`.replace(/'/g, '"'))) { ids.add(T.model); for (const m of Object.values(T.phaseModels || {})) ids.add(m); } } // 第 6～10 關 Boss／中頭目與第二階段模型
    for (const id of ({ stage1: ['daji_h', 'daji_d'], stage2: ['aobing_d'], stage5: ['daji_h'] })[key] || []) ids.add(id);
    if (n > 1) for (const id of PLAYABLE) if (id !== this.soul.id && (SOULS[id].unlockStage || 0) < n) ids.add(id + '_h');
    return [...ids].filter((id) => MODELS[id]);
  }
  heroModels(id) { const S = SOULS[id], M = S && S.models; return M ? [M.human, M.divine, this.isAwakened(id) && S.beastModel, M.weapon, M.weaponDivine].filter((x) => typeof x === 'string' && MODELS[x]) : []; } // 已覺醒才下載獸形模型
  // 獸神化獸形模型：已覺醒才在背景載入，不擋住進遊戲
  loadBeastView(h) { const S = this.soul, B = S.beastModel; if (!B || !MODELS[B] || h.views.beast || !this.isAwakened(S.id)) return; makeView(B, { height: S.beastH }).then((v) => { if (!v || h !== this.hero) return; h.views.beast = v; if (this.safeMode) this.toBasic(v.root); }); }
  // 開場讀取：只讀「已解鎖的角色＋片頭曲＋第 N+1 關（目前選的關卡）的地圖、Boss、音樂」；其他關卡等要玩時才下載，玩的時候先在背景下載下一關
  async bootLoad() {
    const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);
    const key = this.stageId, cur = STAGES[key];
    const charIds = uniq(PLAYABLE.filter((id) => this.isUnlocked(id) || id === this.soul.id).flatMap((id) => this.heroModels(id)).concat(this.stageModels(key)));
    const jobs = [], ok = {}; let done = 0;
    const bar = $('bootBar'), txt = $('bootTxt');
    // 主題曲《封神一念》最先開始：串流播放（邊下載邊播），等它開始緩衝（最多 3 秒）再讀其他資料
    if (txt) txt.textContent = '讀取中 0%'; const stopLore = startLore($('bootLore')); // 小知識一開始就輪播
    const played = Bgm.playStream('menu'); played.then((ok) => { if (!ok) this.showTapForTheme(); });
    if (Bgm.stream) await Promise.race([new Promise((r) => { Bgm.stream.el.addEventListener('canplay', r, { once: true }); Bgm.stream.el.addEventListener('error', r, { once: true }); }), new Promise((r) => setTimeout(r, 3000))]);
    const add = (label, p) => jobs.push(p.then(() => true, (e) => { console.warn('預先載入失敗', label, e && e.message); return false; }).then((r) => { done++; const pc = Math.round(done / jobs.length * 100); if (bar) bar.style.width = pc + '%'; if (txt) txt.textContent = `讀取中 ${pc}%`; return r; })); // 只顯示百分比，不顯示讀的是什麼
    for (const id of charIds) add(MODELS[id].name || id, loadModel(id).then(() => { ok[id] = true; }, (e) => { ok[id] = false; throw e; }));
    const stF = Bgm.sceneFile(key);
    if (stF) add(cur.name.split('・')[0] + '音樂', Bgm.fileBuf(stF));
    if (!cur.World || !cur.Story) add(cur.name.split('・')[0] + '資料', this.loadStage(key, true));
    await Promise.all(jobs);
    if (txt) txt.textContent = '讀取完成'; if (bar) bar.style.width = '100%'; { const el = $('selLoad'); if (el) el.textContent = ''; }
    const go = $('bootGo'), boot = $('boot');
    const enter = () => { stopLore(); if (boot) boot.style.display = 'none'; Bgm.unlock(); };
    if (navigator.webdriver || !boot) enter(); else if (go) { go.style.display = ''; go.onclick = enter; }
    return ok;
  }
  // 瀏覽器擋自動播放時：不顯示任何提示，玩家第一次點畫面或按鍵就自動開始播主題曲
  showTapForTheme() {
    const f = () => Bgm.resumeStream().then((ok) => { if (ok) { removeEventListener('pointerdown', f); removeEventListener('keydown', f); removeEventListener('touchstart', f); } });
    addEventListener('pointerdown', f); addEventListener('keydown', f); addEventListener('touchstart', f, { passive: true });
  }
  // 背景預先下載某一關（地圖／劇情程式、Boss 與 NPC 模型、音樂）；一個接一個，不搶目前這關的頻寬
  prefetchStageBg(key) {
    const S = STAGES[key]; if (!S || S._pre) return S && S._pre; const label = S.name.split('・')[0];
    S._pre = (async () => {
      await this.loadStage(key, true).catch(() => {});
      for (const id of this.stageModels(key)) await loadModel(id).catch(() => {});
      const f = Bgm.sceneFile(key); if (f) await Bgm.fileBuf(f).catch(() => {});
      console.info(`[預載] ${label} 已在背景準備好`);
    })();
    return S._pre;
  }
  // 連線：所有玩家（房主端包含其他玩家的分身）、妖怪要攻擊的對象
  players() { return this.coop && this.coop.active ? this.coop.players() : [this.hero]; }
  targetOf(e) { return this.coop && this.coop.inRun && this.coop.isHost ? this.coop.targetOf(e) : this.hero; }
  stageName() { return STAGES[this.stageId].name; }
  startCoopStage(stage, host) { if (!STAGES[stage]) return; this.coopCarried = !host && !this.stageUnlocked(stage); this.stageId = stage; $('coop').style.display = 'none'; $('stageClear').style.display = 'none'; $('select').style.display = 'none'; document.body.classList.remove('menu'); this.setPaused(false); this.clearGameOver(); this.mode = 'story'; this.resetScene(); if (!host) this.banner('連線：' + STAGES[stage].name, 2); }
  coopCleared(key) { if (this.story && this.story.finish) { this.story.key = key; this.story.finish(); } const nx = STAGES[key] && STAGES[key].next; $('scNext').style.display = nx ? '' : 'none'; if (nx) $('scNext').textContent = '下一關（和房主一起）'; $('scRetry').style.display = 'none'; } // 一般玩家也能按下一關：請房主開下一關／房主已開就直接跟進
  spawnEnemies() {
    for (const e of this.enemies) e.dispose();
    if (this.coop && this.coop.isGuest && this.mode === 'story') { this.enemies = []; this.kills = 0; this.cleared = false; $('clear').style.display = 'none'; return; } // 連線一般玩家：妖怪由房主傳來
    this.enemies = (this.mode === 'sandbox' ? FS_SPAWNS : STAGES[this.stageId].cfg.roamers).map(([t, x, z]) => new Demon(this.scene, t, x, z)); this.kills = 0; this.cleared = false; $('clear').style.display = 'none';
  }
  // 關卡資料按需下載：地圖、劇情程式在第一次進那一關時才下載（音樂為即時合成或該關自己的音檔）
  async loadStage(id, quiet) {
    const S = STAGES[id]; if (!S || (S.World && S.Story)) return S;
    if (!S._loading) { if (!quiet) { const el = $('selLoad'); if (el) el.textContent = `下載 ${S.name.split('・')[0]} 資料中…`; this.banner(`下載 ${S.name.split('・')[0]} 資料中…`, 1.2); }
      S._loading = Promise.all([S.World || S.loadWorld(), S.Story || S.loadStory()]).then(([W, St]) => { S.World = W; S.Story = St; const el2 = $('selLoad'); if (el2 && el2.textContent.startsWith('下載')) el2.textContent = ''; return S; }, (e) => { S._loading = null; throw e; }); }
    return S._loading;
  }
  // 進關時同時下載這一關會用到的模型（夥伴、Boss、村民），不用一個一個等
  prefetchStage(S) {
    const key = Object.keys(STAGES).find((k) => STAGES[k] === S), n = +key.slice(5);
    for (const id of this.stageModels(key)) loadModel(id).catch(() => {}); // 這一關要用的（多半已讀好）
    // 邊玩邊下載：下一關（N+1）＋通過這關後加入的角色（凡身＋神化）
    setTimeout(async () => {
      if (S.next) await this.prefetchStageBg(S.next);
      for (const id of PLAYABLE) if (SOULS[id].unlockStage === n) for (const m of this.heroModels(id)) await loadModel(m).catch(() => {});
      for (const id of PLAYABLE) { const B = SOULS[id].beastModel; if (SOULS[id].awakenStage === n && B && MODELS[B] && this.isUnlocked(id)) await loadModel(B).catch(() => {}); } // 這關會覺醒的角色：先下載獸形
    }, 4000);
  }

  async resetScene() {
    if (this.mode === 'story') this.stats.stageStart(this.stageId, this.soul.id, this.coop.active); // 統計：進關（重新挑戰也算一次）
    if (this.story) { this.story.dispose(); this.story = null; }
    const tok = this._resetTok = (this._resetTok || 0) + 1, mode = this.mode;
    await this.useWorld(this.mode === 'sandbox' ? 'stage1' : this.stageId);
    if (tok !== this._resetTok || mode !== this.mode) return;
    if (this.mode === 'story') await this.loadStage(this.stageId);
    if (tok !== this._resetTok) return;
    if (this.food) { this.food.dispose(); this.food = null; } // 補血食物：依關卡設定擺放
    if (this.mode === 'story') { const C = STAGES[this.stageId].cfg; this.food = new FoodField(this.scene, (C && C.food) || [], { dropRate: C && C.foodDrop != null ? C.foodDrop : 1 }); } /* 每一關的敵人都會隨機掉食物，機率看敵人強弱（見 Food.js maybeDrop） */
    this.spawnEnemies(); this.combat.clear(); this.hero.spawn.copy(this.world.spawn); this.hero.reset(); this.hero.tf.count = 0; if (this.beast) this.beast.reset(); this.loadBeastView(this.hero); this.hero.tf.awakened = this.isAwakened(this.soul.id); this.refreshSkillNames(); this.lock = null; this.cam.target.copy(this.world.spawn); this.cam.yaw = 0; this.setPaused(false);
    this.restoreCam();
    $('scRetry').style.display = ''; this.clearGameOver(); if (this.mode === 'story') this.stageSouls = ShenHun.value; // 進關時的神魂（神魂耗盡重新挑戰時還原）
    if (this.mode === 'story') { const S = STAGES[this.stageId]; this.prefetchStage(S); this.story = this.coop.active ? this.coop.makeStory(this.stageId, S.Story, S.cfg) : new S.Story(this); this.story.start(); }
  }
  // ---- 角色選擇 ----
  // 輔助神獸（楊戩：嘯天犬）
  async setupPet() {
    if (this.pet) { this.pet.dispose(); this.pet = null; }
    const id = this.soul.models && this.soul.models.pet; if (!id) return;
    const h = this.hero, asset = await loadModel(id).catch(() => null); if (!asset || h !== this.hero) return;
    this.pet = new Companion(this, asset, h.pos.x - 1.8, h.pos.z + 1); if (this.safeMode) this.toBasic(this.pet.obj);
  }
  async applyHeroModels() {
    const h = this.hero, M = this.soul.models; if (!M) { h.hidden = false; h.obj.visible = true; return; }
    // 保險：模型讀太久（網路慢或卡住）就先用替代模型顯示角色，讀好後再換上，角色不會一直隱形
    const reveal = setTimeout(() => { if (h === this.hero && h.hidden) { console.warn('[hero] 模型讀取超過 12 秒，先顯示替代模型'); h.hidden = false; h.obj.visible = true; } }, 12000);
    try {
      const [hv, dv] = await Promise.all([makeView(M.human, { height: 1.8, weapon: M.weapon || false }), makeView(M.divine, { height: this.soul.transformed.height, weapon: (M.weaponDivine ?? M.weapon) || false })]);
      if (h !== this.hero) return; // 讀取期間換了角色
      h.useModels(hv, dv); if (this.safeMode) this.toBasic(h.obj);
      this.loadBeastView(h);
      await this.setupPet();
    } catch (e) { console.warn('[hero] 角色模型載入失敗，改用替代模型', e); } finally { clearTimeout(reveal); if (h === this.hero) { h.hidden = false; h.obj.visible = true; } } // 模型好了（或載入失敗改用替代模型）才顯示
  }
  // 角色解鎖：測試開關全部顯示，或已通過 unlockStage 關
  isUnlocked(id) { const S = SOULS[id]; if (!S || !S.available) return false; if (FS_TEST.unlockAll || !S.unlockStage) return true; const p = load(KEYS.progress, {}); return !!(p['stage' + S.unlockStage] && p['stage' + S.unlockStage].cleared); }
  // 獸神化覺醒：通過 awakenStage 關（妲己第五關；哪吒六、雷震子七、敖丙八、黃天化九、楊戩十）
  isAwakened(id) { const S = SOULS[id]; if (!S || !S.awakenStage || !this.isUnlocked(id)) return false; if (FS_TEST.unlockAll && FS_TEST.awakenAll) return true; return this.stageClearedRaw('stage' + S.awakenStage); }
  stageUnlocked(id) { const S = STAGES[id]; if (!S) return false; if (FS_TEST.unlockAll || !S.req) return true; const p = load(KEYS.progress, {}); return !!(p[S.req] && p[S.req].cleared); }
  // 建立地圖：第一關有正式美術版（VillageHD），其他關卡暫用原本版本＋地形貼圖強化；網址 ?hd=0 可看舊版
  hdEnabled() {
    if (/[?&]hd=1/.test(location.search)) return true; if (this.safeMode || /[?&]hd=0/.test(location.search)) return false;
    let pref = null; try { if (localStorage.getItem('fengshen.safe') === '1') return false; pref = localStorage.getItem('fengshen.hd'); } catch (e) { /* 無痕 */ }
    if (pref === '0') return false; if (pref === '1') return true;
    return !this.weakDevice(); // 沒設定過：弱裝置自動用流暢版
  }
  // 弱裝置判斷：舊手機 GPU、記憶體 ≤3GB、核心數 ≤4 的手機
  weakDevice() {
    if (this._weak != null) return this._weak; let gpu = '';
    try { const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { /* */ }
    const oldGpu = /Adreno \(TM\) (2|3|4|50|51|52|53)\d|Mali-(4|T[67])|PowerVR SGX|PowerVR Rogue G6|Apple A(7|8|9|10)\b|SwiftShader-mobile/i.test(gpu);
    const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    this.gpuName = gpu; return (this._weak = !!(this.isMobile && (oldGpu || mem <= 3 || cores <= 4)));
  }
  // 正式美術畫面 開／關（暫停選單）；auto＝依裝置自動
  setHD(on) {
    try { localStorage.setItem('fengshen.hd', on ? '1' : '0'); } catch (e) { /* */ }
    if (this.world && this.world.id === 's1' && ((this.world.renderProfile === 'hd') !== on)) { this.rebuildStage1(); this.banner(on ? '已開啟正式美術畫面' : '已切換為流暢畫面', 1.6); }
  }
  // 重建第一關地圖（切換正式／流暢畫面或畫質）：劇情放的柵欄碰撞要搬到新地圖
  rebuildStage1() { const keep = this.world.boxes.filter((b) => b.barrier); this.world.dispose(); this.world = this.makeWorld(STAGES.stage1); this.world.boxes.push(...keep); }
  // 執行中太卡：先降畫質，降到最低還是卡就改用流暢畫面（只影響這台裝置）
  autoDowngrade(fps) {
    const order = ['high', 'medium', 'low'], i = order.indexOf(this.qName);
    if (i >= 0 && i < 2) { this.setQuality(order[i + 1]); this.banner(`畫面較卡（${fps.toFixed(0)} FPS），已自動降低畫質`, 1.6); return; }
    if (this.world && this.world.renderProfile === 'hd') { try { localStorage.setItem('fengshen.hd', '0'); } catch (e) { /* */ } this.rebuildStage1(); this.banner('已自動切換為流暢畫面（暫停選單可再開啟正式美術）', 2.2); }
  }
  makeWorld(S) {
    let w;
    if (S === STAGES.stage1 && this.hdEnabled()) { try { w = new VillageHD(this.scene, { quality: this.qName }); } catch (e) { console.warn('正式版地圖建立失敗，改用舊版', e); w = null; } }
    if (!w) { w = new S.World(this.scene); if (this.safeMode) { this.toBasic(w.root); this.scene.fog = null; } else { const pbr = this.pbrTerrain(); try { enhanceWorld(w, { ...this.terrainOpts(), material: pbr ? terrainMaterialPBR : null }); } catch (e) { console.warn('地形強化失敗', e); } if (pbr) loadTerrainPH().catch((e) => console.warn('正式材質下載失敗', e)); } }
    this.pipe.use(w.renderProfile || 'legacy'); this.setupLegacyShadows(w); this.camera.far = w.cameraFar || 300; this.camera.updateProjectionMatrix();
    this.pipe.onTooSlow = (fps) => this.autoDowngrade(fps);
    // 預先編譯著色器：避免第一次看到某個物件時卡一下
    if (this.renderer.compileAsync && this.renderer.extensions.has('KHR_parallel_shader_compile')) { try { this.renderer.compileAsync(this.scene, this.camera).catch(() => {}); } catch (e) { /* */ } }
    return w;
  }
  // 畫質模式（美術面板、設定選單）：電腦高畫質／手機中畫質／低階手機效能
  // 第 2～10 關正式材質（PBR＋Poly Haven 細節＋法線）：高畫質模式且不是低畫質
  pbrTerrain() { return !this.safeMode && this.hdEnabled() && this.qName !== 'low'; }
  // 第 2～10 關的太陽／月光陰影：跟著主角的陰影範圍（高畫質 2048、中畫質 1024；低畫質關閉）
  setupLegacyShadows(w) {
    const r = this.renderer; let L = null;
    if (w && w.renderProfile !== 'hd' && w.mesh && this.pbrTerrain()) w.root.traverse((o) => { if (o.isDirectionalLight && (!L || o.intensity > L.intensity)) L = o; }); // 最亮的太陽／月光
    if (this.lsun && this.lsun.L !== L) { this.lsun.L.castShadow = false; this.lsun = null; }
    if (!L) { if (!w || w.renderProfile !== 'hd') r.shadowMap.enabled = false; return; }
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
    const size = this.qName === 'high' ? 2048 : 1024; L.castShadow = true; if (L.shadow.mapSize.x !== size) { L.shadow.mapSize.set(size, size); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
    const C = L.shadow.camera; C.left = C.bottom = -38; C.right = C.top = 38; C.near = 1; C.far = 220; C.updateProjectionMatrix(); L.shadow.bias = -0.0005; L.shadow.normalBias = 0.05;
    if (!L.target.parent) w.root.add(L.target);
    w.mesh.receiveShadow = true; w.mesh.castShadow = true;
    w.root.traverse((o) => { if (o.isInstancedMesh && o.material && o.material.userData && o.material.userData.terrainPBR) { o.castShadow = true; o.receiveShadow = true; } });
    this.lsun = { L, off: L.position.clone().sub(L.target.position).normalize().multiplyScalar(90), t: 0 };
  }
  updateLegacyShadows(dt) {
    const S = this.lsun; if (!S) return; const p = this.hero.pos, L = S.L;
    L.position.set(Math.round(p.x) + S.off.x, S.off.y, Math.round(p.z) + S.off.z); L.target.position.set(Math.round(p.x), 0, Math.round(p.z)); L.target.updateMatrixWorld();
    if ((S.t += dt) > 1) { S.t = 0; for (const e of [this.hero, ...this.enemies]) e.obj && e.obj.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; }); }
  }
  setQuality(q) {
    this.qName = q; this.settings.quality = q; try { saveSettings(this.settings); } catch (e) { /* */ }
    this.pipe.setQuality(q); applyPixelRatio(this.renderer, QUALITY[q].pixelRatio, this.isMobile);
    if (this.world && this.world.renderProfile === 'hd') this.rebuildStage1(); else if (this.world) this.setupLegacyShadows(this.world);
  }
  // 換地圖（不同關卡）
  async useWorld(id) {
    let S = STAGES[id] || STAGES.stage1; const wid = S.wid || (id === 'stage1' ? 's1' : 's' + id.replace('stage', ''));
    if (this.world && this.world.id === wid) return;
    if (!S.World) { await this.loadStage(id); if (this.world && this.world.id === wid) return; }
    if (this.world) this.world.dispose();
    this.world = this.makeWorld(S);
  }
  buildStages() {
    const box = $('selStages'); box.innerHTML = '';
    for (const [id, S] of Object.entries(STAGES)) {
      const un = this.stageUnlocked(id), b = document.createElement('button'); b.className = 'stg' + (id === this.stageId ? ' on' : '') + (un ? '' : ' locked'); b.dataset.stage = id;
      b.innerHTML = un ? `${S.name.replace('・', '<br>')}${S.req && FS_TEST.unlockAll && !this.stageClearedRaw(S.req) ? '<small>測試開放</small>' : ''}` : `🔒 ${S.name.split('・')[0]}<small>通過前一關解鎖</small>`;
      if (un) b.onclick = () => this.selectStage(id); else b.disabled = true; box.appendChild(b);
    }
    $('selStart').textContent = '開始' + STAGES[this.stageId].name.split('・')[0]; $('selSub').textContent = STAGES[this.stageId].name + '　—　選擇角色';
  }
  stageClearedRaw(id) { const p = load(KEYS.progress, {}); return !!(p[id] && p[id].cleared); }
  selectStage(id) {
    if (!this.stageUnlocked(id) || id === this.stageId) return;
    this.stageId = id; this.settings.lastStage = id; saveSettings(this.settings);
    this.buildStages(); this.prefetchStageBg(id); // 選了別的關卡：開始下載那一關
    this.useWorld(id).then(() => { if (this.stageId !== id || this.mode !== 'select') return; this.spawnEnemies(); this.combat.clear(); this.hero.spawn.copy(this.world.spawn); this.hero.reset(); this.hero.yaw = 0; this.cam.target.copy(this.world.spawn); });
  }
  onStageClear(key) {
    this.stats.stageEnd('clear');
    { const R = FS_RULES.gain, n = Math.round((R.clear || 0) + (R.clearPerStage || 0) * (this.stageNo() - 1)); if (n) ShenHun.add(n); $('scSoul').textContent = `神魂 +${n}　（共 ${ShenHun.value}・回魂丹 ×${ShenHun.pills}）`; this.flashSouls(); }
    const S = STAGES[key]; $('scTitle').textContent = S.name.split('・')[0] + ' 完成！'; $('scDesc').textContent = S.clear;
    const nx = S.next && STAGES[S.next]; $('scNext').style.display = nx ? '' : 'none'; if (nx) $('scNext').textContent = '下一關：' + nx.name.split('・')[1];
  }
  nextStage() { const nx = STAGES[this.stageId].next; if (!nx) return; if (this.coop.active) { if (this.coop.isHost) this.coop.hostStart(nx); else this.coop.requestNext(); return; } this.stageId = nx; this.settings.lastStage = nx; saveSettings(this.settings); this.resetScene(); }
  buildSelect() {
    const box = $('selCards'); box.innerHTML = '';
    for (const id of PLAYABLE) {
      const S = SOULS[id], c = document.createElement('button'), un = this.isUnlocked(id); if (!un) continue; /* 還沒加入的角色不顯示（依劇情通關後才出現） */ c.className = 'card' + (un ? '' : ' locked'); c.dataset.soul = id; c.style.setProperty('--c', S.color || '#ffd9a0');
      c.innerHTML = un ? `<i>${S.uiIcon}</i><b>${S.displayName}</b><small>${S.title}・${S.rarity}${S.unlockStage && FS_TEST.unlockAll ? '・測試開放' : ''}</small><span>${S.lore}</span><em>神化 ${S.transform.duration} 秒：${S.formNames[1]}</em>${S.awakenStage ? (this.isAwakened(id) ? `<em class="sup">✦ 獸神化：${S.formNames[2]}</em>` : `<em class="sup off">獸神化：通過第 ${S.awakenStage} 關覺醒</em>`) : ''}`
        : `<i>🔒</i><b>${S.displayName}</b><small>${S.title}・${S.rarity}</small><em>通過第 ${S.unlockStage} 關後加入</em>`;
      if (un) c.onclick = () => this.selectSoul(id); else c.disabled = true; box.appendChild(c);
    }
    this.markSelected(); this.buildStages();
  }
  markSelected() { for (const c of document.querySelectorAll('#selCards .card')) c.classList.toggle('on', c.dataset.soul === this.soul.id); }
  selectSoul(id) {
    if (!SOULS[id] || id === this.soul.id || !this.isUnlocked(id)) return;
    this.hero.dispose(); this.soul = SOULS[id]; this.hero = new Hero(this.scene, this.world.spawn, this.soul); this.hero.tf.awakened = this.isAwakened(this.soul.id); this.hero.yaw = 0; this.hero.hidden = true; this.hero.obj.visible = false;
    this.applyHeroModels(); this.refreshSkillNames(); this.markSelected();
    this.settings.lastSoul = id; saveSettings(this.settings); this.stats.setSoul(id);
  }
  openSelect() {
    this.stats.stageEnd('leave'); if (this.food) { this.food.dispose(); this.food = null; } // 統計：沒過關就回選單＝中途離開（已過關／失敗的那筆已經結束，不會重複）
    if (this.story) { this.story.dispose(); this.story = null; }
    this.mode = 'select'; this.setPaused(false); this.clearGameOver(); this.spawnEnemies(); this.combat.clear(); this.hero.reset(); this.hero.yaw = 0; this.restoreCam();
    this.useWorld(this.stageId).then(() => { if (this.mode !== 'select') return; this.spawnEnemies(); this.hero.spawn.copy(this.world.spawn); this.hero.reset(); this.cam.target.copy(this.world.spawn); });
    document.body.classList.add('menu'); $('select').style.display = 'flex'; this.buildSelect();
  }
  startStory() {
    this.coopCarried = false;
    if (this.coop.active) { if (this.coop.isHost) this.coop.hostStart(this.stageId); return; } // 連線：房主開始，大家一起進關
    $('select').style.display = 'none'; document.body.classList.remove('menu'); this.mode = 'story'; this.resetScene();
  }
  camBig() { return this.hero.super || (this.hero.divine && this.soul.transformed.height > 2.5); } // 神化體型變大時鏡頭才拉遠
  // 大型 Boss 戰鏡頭拉遠
  restoreCam() { const B = this.story && this.story.boss, big = B && B.alive && B.T.height > 3.5, k = this.camBig() ? 1.8 : big ? 1.4 : 1; this.cam.dist = 9.5 * k; this.cam.pitch = big ? 0.5 : 0.42; this.cam.lookHeight = this.camBig() ? 2.6 : 1.4; this._camBig = this.camBig(); this.cam.minDist = 5 * k; this.cam.maxDist = 24 * k; }
  onBossPhase(b) {
    const P = b.PT || b.T.phase2; this.banner((P.name || '第' + (b.phase === 3 ? '三' : '二') + '階段') + '！', 1.6); this.fx.pillar(b.pos, b.mainColor ? b.mainColor() : 0xff4a6a); this.shake(b.phase === 3 ? 0.8 : 0.5);
    if (b.phase === 3) { this.fx.shock(b.pos, 10, b.mainColor()); this.fx.pfx.play('bigBoom', b.pos, { size: 1.6 }); }
    this.story && this.story.onBossPhase && this.story.onBossPhase(b);
    for (const [t, x, z] of P.summon || []) { const e = new Demon(this.scene, t, x, z); e.setState('chase'); e.T = { ...e.T, aggro: 40, leash: 60 }; this.enemies.push(e); if (this.safeMode) this.toBasic(e.v.g); }
  }

  // ---- 遊戲事件（Hero／Demon／Combat 回呼）----
  onHeroHit(e, r) { const CF = FS_FX.camera; this.hitstop = r.crit ? CF.hitstopCrit : CF.hitstop; this.comboN++; this.comboT = 1.6; addTrauma(this.cam, (r.crit ? 0.18 : 0.08) * CF.shake);
    const F = FS_FX.souls[this.soul.id]; if (F && F.element) this.fx.vfx.element(F.element, e.pos, hex(F.elemColor), (this.hero.divine ? 1.3 : 0.7) * (r.crit ? 1.4 : 1)); }
  onTransformStart(h) { this.fx.sound('transform'); this.fx.pillar(h.pos, hex(FS_FX.human.transformPillar)); { const F = FS_FX.souls[this.soul.id]; if (F) { this.fx.vfx.transform(h.pos, hex(F.elemColor || F.slash), F.element); this.fx.pfx.play({ light: 'holyPillar', fox: 'foxCircle', fire: 'flamePillar', thunder: 'thunderStrike', water: 'geyser', earth: 'slam' }[F.element] || 'holyPillar', h.pos, { speed: 1.2 }); } } addTrauma(this.cam, 0.4); this.showSoulCost(h.tf.cost(h.tf.super)); if (this.stageId === 'stage1' && this.mode === 'story' && !this.tutDone('sk')) { this.setTutDone('sk'); clearTimeout(this._skT); setTimeout(() => { $('tutSk').classList.add('show'); this._skT = setTimeout(() => $('tutSk').classList.remove('show'), 6000); }, 1400); } if (h.tf.super) this.onSuperStart(h); else this.banner('神化覺醒・' + this.soul.displayName, 1.6); }
  onSuperStart(h) { const F = FS_FX.souls[this.soul.id] || {}, c = hex(F.elemColor || '#ffe6a0'); this.fx.shock(h.pos, 12, c); this.fx.pillar(h.pos, 0xfff0c0); this.fx.pfx.play('sunburst', h.pos, { size: 2.2 }); this.fx.pfx.play('bigBoom', h.pos, { size: 1.4 }); this.shake(0.8); addTrauma(this.cam, 0.7); this.banner('獸神化・' + this.soul.displayName, 2.4); const P = this.soul.beast && this.soul.beast.passive; if (P) setTimeout(() => this.fx.number(h.pos, '被動：' + P.name, 'skillname'), 1600); }
  onTransformBurst(h) { this.combat.burst(h); }
  onFormChange(s, prev) {
    if (s === 'cooldown') this.banner(this.hero.tf.super ? '獸神化解除' : '神化解除', 1);
    // 神化時鏡頭拉遠（機械楊戩約 5 公尺高），解除後還原
    const big = this.camBig(); if (big !== this._camBig) { this._camBig = big; const k = big ? 1.8 : 1 / 1.8; this.cam.minDist *= k; this.cam.maxDist *= k; this.cam.dist *= k; this.cam.lookHeight = big ? 2.6 : 1.4; }
    this.refreshSkillNames();
  }
  banner(text, sec) { const b = $('banner'); b.textContent = text; b.classList.add('show'); clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('show'), sec * 1000); }
  refreshSkillNames() { const sk = this.hero.skills; sk.forEach((S, i) => { for (const el of document.querySelectorAll(`[data-skill="${i}"]`)) { const n = el.querySelector('.sn'); if (n) n.textContent = this.hero.skillLocked(i) ? '🔒' + S.name : (el.classList.contains('tb') ? S.name.slice(0, 2) : S.name); } }); if (document.body.classList.contains('divine') !== this.hero.divine) for (const el of document.querySelectorAll('[data-skill]')) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } document.body.classList.toggle('divine', this.hero.divine); }
  onEnemyKilled(e) {
    this.fx.vfx.death(e.pos, null, e.isBoss); this.fx.pfx.play(e.isBoss ? 'bigBoom' : 'poof', { x: e.pos.x, y: 0, z: e.pos.z }, { size: e.isBoss ? 1.3 : Math.min(1.6, 0.7 + (e.radius || 0.5) * 0.6), speed: e.isBoss ? 1.2 : 1.4 });
    this.kills++; if (this.lock === e) this.lock = null; this.soulReward(e); if (this.food) this.food.maybeDrop(e);
    if (this.story) this.story.onKill(e);
    if (this.mode === 'sandbox' && !this.cleared && this.enemies.every((x) => !x.alive)) { this.cleared = true; $('clear').style.display = 'block'; }
  }
  onHeroDamaged(dmg, blocked) {
    if (blocked && this._tutPraise === 'guard') { this._tutPraise = null; this.fx.number(this.hero.pos, '格擋成功！', 'skillname'); } /* 格擋教學後第一次成功 */ this.fx.number(this.hero.pos, (blocked ? '格擋 ' : '-') + dmg, blocked ? 'block' : 'hurt'); this.fx.sound(blocked ? 'block' : 'hurt'); addTrauma(this.cam, blocked ? 0.1 : 0.3); if (!blocked) $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90); }
  onDodged() { if (this.time - (this.lastDodgeMsg || 0) > 0.4) { this.lastDodgeMsg = this.time; if (this._tutPraise === 'dodge') { this._tutPraise = null; this.fx.number(this.hero.pos, '閃避成功！', 'skillname'); } else this.fx.number(this.hero.pos, '閃避', 'dodge'); } }
  // ---- 神魂（生命次數＝回魂丹）----
  get shenhun() { return ShenHun; }
  // 神魂靠打擊慢慢累積：每隻敵人的神魂量＝體力 ÷ hpPerSoul（Boss／頭目用 bossHpPerSoul）× 關卡加成；打掉幾成體力就拿幾成
  stageNo() { return +String(this.stageId).replace('stage', '') || 1; }
  soulValue(e) { const R = FS_RULES.gain; return (e.hpMax || 0) / Math.max(1, e.isBoss ? R.bossHpPerSoul : R.hpPerSoul) * (1 + R.stageBonus * (this.stageNo() - 1)); }
  onEnemyDamaged(e, d) {
    if (this.mode !== 'story' || !(d > 0) || !e.hpMax) return;
    if (e._soulV == null) { e._soulV = this.soulValue(e); e._soulGot = 0; }
    const add = Math.min(e._soulV - e._soulGot, d / e.hpMax * e._soulV); if (add <= 0) return; e._soulGot += add;
    this.soulAcc = (this.soulAcc || 0) + add; const n = Math.floor(this.soulAcc + 1e-6); if (n > 0) { this.soulAcc -= n; ShenHun.add(n); this.flashSouls(); }
  }
  soulReward(e) { if (this.mode === 'story' && e.isBoss && e._soulV) this.fx.number(e.pos, `神魂 +${Math.round(e._soulV)}`, 'skillname'); }
  // ---- 第一關神化教學：神魂夠神化、身邊有妖怪時跳出一次（存檔記住看過）----
  tutDone(k) { const t = load(KEYS.tut, {}); return !!t[k]; }
  setTutDone(k) { const t = load(KEYS.tut, {}); t[k] = 1; save(KEYS.tut, t); }
  // 操作教學卡片（格擋／閃避／離開關卡／食物）：key 存檔只出現一次；targets＝要發亮的按鍵；hold＝暫停遊戲
  showTut(key, title, text, targets = [], { hold = true, auto = 0 } = {}) {
    this.setTutDone(key); this._tutOpen = key; this.tutHold = hold && !this.coop.active; // 連線時不暫停
    $('tutCardTitle').textContent = '✦ ' + title; $('tutCardText').textContent = text; $('tutCard').classList.toggle('nohold', !hold);
    this._tutGlow = targets.map((q) => document.querySelector(q)).filter(Boolean); this._tutGlow.forEach((el) => el.classList.add('tutGlow'));
    $('tutCard').classList.add('show'); if (this.tutHold && document.pointerLockElement) document.exitPointerLock();
    clearTimeout(this._tutT); if (auto || this.coop.active) this._tutT = setTimeout(() => this.closeTut(), (auto || 9) * 1000);
  }
  closeTut() {
    clearTimeout(this._tutT); const k = this._tutOpen; this.tutHold = false; this._tutOpen = false; $('tutCard').classList.remove('show');
    (this._tutGlow || []).forEach((el) => el.classList.remove('tutGlow')); this._tutGlow = null; this._tutClosedAt = this.time; if (k === 'guard' || k === 'dodge') this._tutPraise = k;
  }
  updateTutorial() {
    const S = this.story, h = this.hero, tf = h.tf; if (this.tutHold || this._tutOpen) return;
    if (this.mode !== 'story' || this.stageId !== 'stage1' || !S) return;
    if (S.cutscene || S.freeze || this.paused || this.gameOver || !h.alive || $('dlg').classList.contains('show')) return;
    if (this.time - (this._tutClosedAt ?? -99) < 2.5) return; // 兩個教學之間隔一下
    const mob = this.isMobile;
    // 格擋、閃避：小妖要出手（蓄力）而且很近的時候教（先格擋，下一次再閃避）
    const threat = !h.busy && this.enemies.find((e) => e.alive && !e.isBoss && e.state === 'windup' && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < 5);
    if (threat && !this.tutDone('guard')) return this.showTut('guard', '格擋教學', mob ? '妖獸要出手了！\n按住右下的「格擋」鍵擋住，正面來的攻擊傷害減少 75%。\n（現在按「格擋」就會開始擋）' : '妖獸要出手了！\n按住滑鼠右鍵（或 K）格擋，正面來的攻擊傷害減少 75%。\n（現在按右鍵／K 就會開始擋）', mob ? ['#tBlock'] : []);
    if (threat && this.tutDone('guard') && !this.tutDone('dodge') && this.time - this._tutClosedAt > 5) return this.showTut('dodge', '閃避教學', mob ? '也可以按「閃避」翻滾躲開！\n翻滾的瞬間無敵，攻擊打不到你，可以配合搖桿往旁邊翻。\n（現在按「閃避」就會翻滾）' : '也可以按 Shift 翻滾躲開！\n翻滾的瞬間無敵，攻擊打不到你，可以配合方向鍵往旁邊翻。\n（現在按 Shift 就會翻滾）', mob ? ['#tDodge'] : ['.sk[data-dodge]']);
    // 離開關卡：神化教過之後，第一次體力低於 35%，或要前往天壇打 Boss 時
    if (this.tutDone('tf') && !this.tutDone('leave') && (h.hp < h.hpMax * 0.35 || S.phase === 'travel')) return this.showTut('leave', '離開關卡', '打不過的話，可以按左上角的「⇤」離開關卡，回到選關畫面。\n已經得到的神魂都會保留，不會減少。', ['#btnLeave']);
    // 食物：第一次看到地上的食物（不暫停，7 秒後收起）
    if (!this.tutDone('food') && this.food) { const f = this.food.nearest(h.pos, 9); if (f) return this.showTut('food', '補體力', `地上的${f.T.name}可以補體力（回復 ${Math.round(f.T.heal * 100)}%），走過去就會吃掉。\n體力滿的時候不會吃，會留在原地。`, [], { hold: false, auto: 7 }); }
    if (this.tutDone('tf')) return;
    // 救完村民（Stage1 設 tutTfReady）、劇情對話結束、恢復操作後才教
    if (S.cutscene || S.freeze || this.paused || this.gameOver || !S.tutTfReady || $('dlg').classList.contains('show')) return;
    if (!h.alive || h.busy || !tf.ready) return;
    this.setTutDone('tf'); this._tutOpen = true; this.tutHold = !this.coop.active; // 連線時不暫停（不能讓大家停住）
    $('tutTfText').textContent = `村民得救了！神魂已經有 ${ShenHun.value} 點，可以神化了！\n點上面發亮的「神化」鍵（或按 G），攻擊、防禦、體力、速度全面提升 ${this.soul.transform.duration} 秒。\n每次神化消耗 ${tf.cost(false)} 神魂，攻擊敵人會慢慢補回來。`;
    $('tutTf').classList.add('show'); $('bTf').classList.add('tut'); if (document.pointerLockElement) document.exitPointerLock();
    if (this.coop.active) this._tutT = setTimeout(() => this.closeTutTf(false), 9000);
  }
  closeTutTf(go) {
    clearTimeout(this._tutT); this.tutHold = false; this._tutOpen = false; $('tutTf').classList.remove('show'); $('bTf').classList.remove('tut');
    if (go && this.hero.startTransform(this, false)) { this._tutSk = true; }
  }
  showSoulCost(n) { const el = $('shCost'); if (!el || !n) return; el.textContent = '-' + n; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  flashSouls() { const r = $('shRow'); if (!r) return; r.classList.remove('gain'); void r.offsetWidth; r.classList.add('gain'); }
  onTransformDenied(sup) {
    const tf = this.hero.tf; if (tf.state !== 'human' || tf.cooldown > 0 || this.time - (this._denyT || -9) < 1.2) return; this._denyT = this.time;
    if (sup && !tf.canSuper) this.banner(this.soul.awakenStage ? `通過第 ${this.soul.awakenStage} 關才能獸神化` : '此角色沒有獸神化', 1.4);
    else this.banner(`神魂不足（${sup ? '獸神化' : '神化'}需要 ${tf.cost(sup)}）`, 1.4);
  }
  onHeroDead() {
    this.lock = null; const c = ShenHun.deathCost, inStory = this.mode === 'story'; if (inStory) this.stats.death();
    if (!inStory) { $('deadMsg').textContent = '3 秒後重生'; $('dead').style.display = 'flex'; return; }
    if (ShenHun.value >= c || this.coop.active) { // 連線中不會整隊陣亡：神魂不夠就扣到 0
      ShenHun.add(-c); this.showSoulCost(c); $('deadMsg').textContent = `失去 ${c} 神魂（回魂丹 -1，剩 ${ShenHun.pills}）\n3 秒後回魂重生`; $('dead').style.display = 'flex'; return;
    }
    // 神魂耗盡：真正陣亡
    this.gameOver = true; ShenHun.set(0); this.stats.stageEnd('fail');
    const back = Math.max(this.stageSouls || 0, FS_RULES.retryMin || 0);
    $('goMsg').textContent = `神魂已用盡，無法再回魂。\n重新挑戰會回到進入本關時的神魂（${back}）。`;
    setTimeout(() => { if (this.gameOver) { $('gameOver').style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock(); } }, 1200);
  }
  askLeave() {
    if (this.mode === 'select') return; this._leavePaused = !this.paused; if (!this.paused) this.setPaused(true); $('pause').style.display = 'none';
    $('leaveMsg').textContent = `回到主畫面（選角）。\n離開不會減少神魂，目前 ${ShenHun.value} 神魂都會保留。` + (this.coop.active ? '\n（會同時退出連線房間）' : '');
    $('leaveAsk').style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock();
  }
  leaveStage() { $('leaveAsk').style.display = 'none'; this.setPaused(false); if (this.coop.active) this.coop.leave(); this.openSelect(); }
  openMenuSettings() { const P = $('pause'); P.classList.add('fromMenu'); $('pTitle').textContent = '設定'; $('pResume').textContent = '關閉'; P.style.display = 'flex'; }
  closeMenuSettings() { const P = $('pause'); P.classList.remove('fromMenu'); $('pTitle').textContent = '暫停'; $('pResume').textContent = '繼續'; P.style.display = 'none'; }
  clearGameOver() { if (this._tutOpen) this.closeTutTf(false); $('tutSk').classList.remove('show'); this.gameOver = false; $('gameOver').style.display = 'none'; $('dead').style.display = 'none'; }
  retryAfterGameOver() { ShenHun.set(Math.max(this.stageSouls || 0, FS_RULES.retryMin || 0)); this.clearGameOver(); this.resetScene(); }
  onHeroRespawn() { $('dead').style.display = 'none'; this.cam.target.copy(this.hero.spawn); }
  shake(k) { addTrauma(this.cam, k * FS_FX.camera.shake); }

  toggleLock() {
    if (this.lock) { this.lock = null; return; }
    const f = this.cam.forward(new THREE.Vector3()); let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (!e.alive) continue; const dx = e.pos.x - this.hero.pos.x, dz = e.pos.z - this.hero.pos.z, d = Math.hypot(dx, dz); if (d > 20) continue;
      const a = Math.abs(angDiff(Math.atan2(dx, dz), Math.atan2(f.x, f.z))); const score = d + a * 8; if (score < bs) { bs = score; best = e; }
    }
    this.lock = best;
  }
  setPaused(v) { if ($('pause').classList.contains('fromMenu')) this.closeMenuSettings(); this.paused = v; $('pause').style.display = v ? 'flex' : 'none'; if (v && document.pointerLockElement) document.exitPointerLock(); }

  buildCmd() {
    const I = this.input, k = I.keys, e = I.edges;
    let mx = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), my = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
    const mv = I.stickVec(I.sticks.move); let runStick = false;
    if (mv[2] > 0.12) { mx = mv[0]; my = -mv[1]; runStick = mv[2] > 0.92; }
    const f = this.cam.forward(new THREE.Vector3()), r = new THREE.Vector3(-f.z, 0, f.x);
    const wx = f.x * my + r.x * mx, wz = f.z * my + r.z * mx;
    const mouseEdge = I.mouse.down && !this.prevMouse; this.prevMouse = I.mouse.down;
    if (this.mode === 'select') return { mx: 0, mz: 0, skill: -1, pause: false };
    let skill = -1; ['Digit1', 'Digit2', 'Digit3'].forEach((key, i) => { if (e.has(key) || e.has('btn:s' + (i + 1))) skill = i; });
    return {
      mx: wx, mz: wz, runStick,
      attack: (mouseEdge && (this.isMobile || I.touchMode || document.pointerLockElement || this.noPointerLock)) || e.has('KeyJ') || e.has('btn:attack'),
      dodge: e.has('ShiftLeft') || e.has('ShiftRight') || e.has('btn:dodge'),
      jump: e.has('Space') || e.has('btn:jump'),
      block: I.mouse.right || k.has('KeyK') || k.has('btn:block'),
      skill, lock: e.has('Tab') || e.has('KeyL') || e.has('btn:lock'),
      transform: e.has('KeyG') || e.has('btn:transform'), superT: e.has('KeyH') || e.has('btn:super'),
      reset: e.has('KeyR') || e.has('btn:reset'), pause: e.has('Escape') || e.has('KeyP'),
    };
  }
  step(dt, cmd) {
    this.time += dt;
    if (this.hitstop > 0) { this.hitstop -= dt; return; } // 命中停頓（打擊感）
    this.hero.update(dt, cmd, this); if (this.beast) this.beast.update(dt, this.hero); // 獸神化：走路特效、被動、吐息、灼燒
    if (this.story) this.story.update(dt);
    if (this.pet) { if (Math.hypot(this.pet.pos.x - this.hero.pos.x, this.pet.pos.z - this.hero.pos.z) > 30) this.pet.pos.set(this.hero.pos.x - 1.8, 0, this.hero.pos.z + 1); this.pet.update(dt, this.mode === 'select' || !!(this.story && (this.story.freeze || this.story.cutscene))); }
    if (this.mode !== 'select' && !(this.story && this.story.freeze)) for (const e of this.enemies) e.update(dt, this);
    this.combat.update(dt, this); if (this.food) this.food.update(dt, this.hero, this);
    if (this.lock && !this.lock.alive) this.lock = null;
    this.comboT -= dt; if (this.comboT <= 0) this.comboN = 0;
  }
  loop(now) {
    const raw = (now - this.last) / 1000, dt = Math.min(0.1, Math.max(0, raw)); this.last = now;
    // 視窗尺寸輪詢：App 內嵌頁面一開始可能是 0 尺寸、之後才撐開（不一定觸發 resize 事件）→ 每幀比對，避免鏡頭比例錯誤導致整個畫面只剩天空
    const W = innerWidth || document.documentElement.clientWidth, H = innerHeight || document.documentElement.clientHeight;
    if (W > 0 && H > 0 && (W !== this._w || H !== this._h)) { this._w = W; this._h = H; this.renderer.setSize(W, H); this.camera.aspect = W / H; this.camera.updateProjectionMatrix(); this.pipe.resize(W, H); }
    { const gl = this.renderer.getContext(), cv = this.renderer.domElement; if (gl.drawingBufferWidth && gl.drawingBufferWidth < cv.width * 0.9 && this.renderer.getPixelRatio() > 0.6) { this.renderer.setPixelRatio(this.renderer.getPixelRatio() * gl.drawingBufferWidth / cv.width); pushErr('drawingBuffer 被裁切，降低像素比'); } }
    const I = this.input;
    // 鏡頭：滑鼠鎖定移動／右鍵拖曳／觸控右半邊
    const aim = I.stickVec(I.sticks.aim, 55), sens = this.settings.camSens;
    const K = I.keys, E = I.edges;
    const rotKeys = ((K.has('KeyC') || K.has('btn:rotR') ? 1 : 0) - (K.has('KeyZ') || K.has('btn:rotL') ? 1 : 0)) * dt * 2.2;
    this.cam.rotate(-I.rot * sens - aim[0] * dt * 2.4 * sens + rotKeys * sens, aim[1] * dt * 1.2);
    const zoomIn = (K.has('btn:zoomIn') || K.has('Equal') ? 1 : 0) - (K.has('btn:zoomOut') || K.has('Minus') ? 1 : 0);
    const zf = (1 + I.wheel * 0.08) * (1 - zoomIn * dt * 1.2); if (zf !== 1) this.cam.zoom(zf); // 縮放（與 P3 相同的 FollowCamera.zoom，限制 5～24 公尺）
    let cmd = this.buildCmd();
    if (this.story && this.story.cutscene && (E.has('Enter') || E.has('Space') || E.has('KeyJ') || E.has('btn:attack') || E.has('NumpadEnter'))) this.story.advance();
    if (this.story) cmd = this.story.overrideCmd(cmd);
    I.rot = 0; I.wheel = 0; I.edges.clear();
    if (cmd.pause) this.setPaused(!this.paused);
    if (cmd.reset && ((this.cleared && this.mode === 'sandbox') || this.paused)) this.resetScene();
    if (this.tutHold && cmd.transform && !this._tutOpen) this.closeTutTf(true); // 教學中按 G／點神化鍵：直接神化
    if (this.tutHold && ((this._tutOpen === 'guard' && cmd.block) || (this._tutOpen === 'dodge' && cmd.dodge))) this.closeTut(); // 格擋／閃避教學：直接按就開始
    if (!this.paused && !this.tutHold) {
      if (cmd.lock) this.toggleLock();
      this.acc += dt * (this.timeScale || 1); let n = 0; let first = true;
      while (this.acc >= STEP && n < 6) { this.step(STEP, first ? cmd : { ...cmd, attack: false, dodge: false, jump: false, skill: -1 }); first = false; this.acc -= STEP; n++; }
      if (n >= 6) this.acc = 0;
    }
    // 鎖定：鏡頭轉到「主角背後看向目標」
    if (this.lock) { const L = this.lock, want = Math.atan2(this.hero.pos.x - L.pos.x, this.hero.pos.z - L.pos.z); this.cam.yaw += angDiff(want, this.cam.yaw) * Math.min(1, dt * 5); this.lockRing.visible = true; this.lockRing.position.set(L.pos.x, 0.07, L.pos.z); this.lockRing.scale.setScalar(L.radius + 0.5); }
    else this.lockRing.visible = false;
    let focus = new THREE.Vector3(this.hero.pos.x, this.hero.pos.y * 0.5, this.hero.pos.z);
    const SC = this.story && this.story.cam;
    if (this.mode === 'select') { this.cam.yaw += dt * 0.35; this.cam.dist += (4.3 - this.cam.dist) * Math.min(1, dt * 3); this.cam.pitch += (0.18 - this.cam.pitch) * Math.min(1, dt * 3); this.cam.lookHeight = 1.0; }
    else if (SC) { const k = Math.min(1, dt * 2.5); this.cam.yaw += angDiff(SC.yaw, this.cam.yaw) * k; const narrow = this.camera.aspect < 1 ? 1.35 : 1; this.cam.dist += (SC.dist * narrow - this.cam.dist) * k; this.cam.pitch += (SC.pitch - this.cam.pitch) * k; this.cam.lookHeight += ((SC.look || 1.4) - this.cam.lookHeight) * k; focus = new THREE.Vector3(SC.focus.x, 0, SC.focus.z); this._inCut = true; }
    else if (this._inCut) { this._inCut = false; this.restoreCam(); }
    this.cam.update(dt, focus); applyShake(this.camera, this.cam, dt, { maxOffset: 0.45 });
    this.scene.userData.camQuat = this.camera.quaternion; this.scene.userData.camPos = this.camera.position;
    this.coop.update(dt);
    this.world.update(dt, this.time, this.camera); this.fx.update(dt * (this.timeScale || 1));
    if (this.fx.hd) this.fx.hd.update(dt * (this.timeScale || 1), this.hero, this.fx, (h) => { const f = FS_FX.souls[h.soul.id] || FS_FX.souls.yangjian; return f && (f.trail || f.color || f.slash) || 0xffd28a; });
    this.pipe.update(dt, this.hero.pos); this.updateLegacyShadows(dt); this.pipe.render();
    this.hud(dt);
    Bgm.play(this.mode === 'select' ? 'menu' : this.mode === 'sandbox' ? 'sandbox' : this.story ? this.story.bgmScene() : this.stageId);
    this.diag(dt);
    const s = this.meter.tick(dt, performance.now() - now);
    if (s) { $('fps').textContent = `FPS ${s.fps.toFixed(0)}・${this.qName}`; if (this.settings.quality === 'auto' && !this.paused && this.pipe.profile !== 'hd') { const nq = this.qGov.sample(s.fps, this.qName); if (nq) { this.qName = nq; applyPixelRatio(this.renderer, QUALITY[nq].pixelRatio, this.isMobile); } } }
    requestAnimationFrame((t) => this.loop(t));
  }
  diag(dt) {
    const info = this.renderer.info.render;
    this._noDraw = info.calls < 5 ? (this._noDraw || 0) + dt : 0;
    if (DEBUG_UI && (this._noDraw > 2 || DIAG.errors.length) && !this._diagAuto) { this._diagAuto = true; this.diagOn = true; }
    // 著色器編譯失敗（部分手機 GPU）→ 自動切換安全顯示模式
    if (!this.safeMode && DIAG.errors.some((e) => /Shader Error|VALIDATE_STATUS|shader/i.test(e) && !/parallel_shader_compile/i.test(e))) this.setSafeMode(true);
    this._dT = (this._dT || 0) + dt; if (!this.diagOn || this._dT < 0.5) { if (!this.diagOn) $('diag').style.display = 'none'; return; } this._dT = 0;
    const gl = this.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const c = this.camera.position, h = this.hero.pos, t = this.cam.target, f = (v) => (Number.isFinite(v) ? v.toFixed(1) : String(v));
    $('diag').style.display = 'block';
    $('diag').textContent = `【除錯資訊】（截圖給 Claude；點 FPS 關閉）\nGPU: ${gpu}\nWebGL2: ${this.renderer.capabilities.isWebGL2 !== false} ctxLost: ${gl.isContextLost()}\n畫布 ${this.renderer.domElement.width}×${this.renderer.domElement.height} 像素比 ${this.renderer.getPixelRatio()}\n繪製 ${info.calls} 三角 ${info.triangles} 程式 ${this.renderer.info.programs ? this.renderer.info.programs.length : '?'}\n鏡頭 ${f(c.x)},${f(c.y)},${f(c.z)} 目標 ${f(t.x)},${f(t.y)},${f(t.z)}\n距離 ${f(this.cam.dist)} 俯角 ${f(this.cam.pitch)} near ${this.camera.near} far ${this.camera.far} aspect ${f(this.camera.aspect)}\n主角 ${f(h.x)},${f(h.y)},${f(h.z)} 狀態 ${this.hero.state} 場景物件 ${this.scene.children.length}\n錯誤：\n${DIAG.errors.join('\n') || '（無）'}`;
  }
  // 安全顯示模式：所有材質改成不打光的基本材質、像素比 1（給 GPU 相容性差的手機）
  setSafeMode(on) {
    this.safeMode = on; try { localStorage.setItem('fengshen.safe', on ? '1' : '0'); } catch (e) { /* 無痕 */ }
    if (!on) { location.reload(); return; }
    if (this.world && this.world.renderProfile === 'hd') this.rebuildStage1(); // 正式版地圖換回一般版
    this.renderer.setPixelRatio(1);
    this.toBasic(this.scene); for (const v of Object.values(this.hero.views)) this.toBasic(v.root);
    this.scene.fog = null; this.banner('已切換安全顯示模式', 1.5); $('pSafe').textContent = '關閉安全顯示模式（重新載入）';
  }
  toBasic(root) {
    root.traverse((o) => {
      if (!o.material || o.material.isMeshBasicMaterial || o.material.isShaderMaterial) return; // 特效用的著色器材質保留
      const m = o.material, b = new THREE.MeshBasicMaterial({ color: m.color ? m.color.clone() : 0xffffff, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.side, map: m.map || null, fog: true });
      o.material = b;
    });
  }
  hud(dt) {
    this.hudT = (this.hudT || 0) + dt; if (this.hudT < 0.08) return; this.hudT = 0; this.updateTutorial();
    { const sb = $('stat').getBoundingClientRect().bottom, y = Math.round(sb + 10) + 'px'; // 任務目標框、教學框一律排在左上角面板（含神化／獸神化鍵）下方，不會擋到按鍵
      if ($('obj').style.top !== y) $('obj').style.top = y; const oy = $('obj').style.display === 'block' ? $('obj').getBoundingClientRect().bottom : sb, ty = Math.round(oy + 16) + 'px'; if ($('tutTf').style.top !== ty) $('tutTf').style.top = ty; }
    const h = this.hero;
    $('hpFill').style.width = (h.hp / h.hpMax * 100) + '%'; $('hpText').textContent = `${Math.ceil(h.hp)} / ${h.hpMax}`;
    const alive = this.enemies.filter((e) => e.alive).length; $('foes').textContent = `妖獸 ${alive} / ${this.enemies.length}`;
    $('combo').textContent = this.comboN >= 2 ? `${this.comboN} 連擊` : ''; $('combo').classList.toggle('show', this.comboN >= 2);
    $('move').textContent = h.state === 'attack' ? h.combo[h.comboIdx].name : h.state === 'skill' ? h.skill.name : h.state === 'transform' ? '神化中…' : h.blocking ? '格擋中' : '';
    h.skills.forEach((S, i) => { const cd = h.cds[i]; for (const el of document.querySelectorAll(`[data-skill="${i}"]`)) { el.style.setProperty('--cd', String(cd / S.cd)); el.querySelector('i').textContent = cd > 0 ? Math.ceil(cd) : ''; } });
    // 神魂／神化（不再有神力條：神化、獸神化都扣神魂）
    const tf = h.tf, T = tf.T, sup = tf.super, sv = ShenHun.value, U = ShenHun.unit;
    $('shVal').textContent = `神魂 ${sv}`; $('shPill').textContent = `回魂丹 ×${ShenHun.pills}`; $('shRow').classList.toggle('low', sv < U);
    { const st = tf.state, on = tf.isDivine, cd = st === 'cooldown', info = (b, isSup, ready) => { const mine = (on || cd) && sup === isSup; b.classList.toggle('ready', ready); b.classList.toggle('on', on && sup === isSup); b.lastChild.textContent = mine ? (st === 'transformed' ? Math.ceil(tf.remaining) + 's' : cd ? Math.ceil(tf.cooldown) + 's' : '') : (cd ? Math.ceil(tf.cooldown) + 's' : ''); };
      info($('bTf'), false, tf.ready); info($('bSup'), true, tf.superReady); $('bSup').classList.toggle('hide', !tf.canSuper); }
    $('formName').textContent = (this.soul.formNames || ['楊戩・人形', '機械楊戩・神化'])[h.super ? 2 : h.divine ? 1 : 0];
    if (tf.ready && !this._readySaid) { this._readySaid = true; if (this.time > 1) this.fx.sound('ready'); } else if (!tf.ready) this._readySaid = false; // 冷卻結束提示音
    for (const el of document.querySelectorAll('[data-dodge]')) el.style.setProperty('--cd', String(h.dodgeCd > 0 ? h.dodgeCd / 0.89 : 0));
    const L = this.lock; $('target').style.display = L ? 'block' : 'none';
    if (L) { $('tName').textContent = L.name; $('tFill').style.width = (L.hp / L.hpMax * 100) + '%'; }
  }
  bindUi() {
    const cv = this.renderer.domElement;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.banner('畫面資源不足，重新載入中…', 3); setTimeout(() => location.reload(), 1500); });
    // 電腦：點畫面鎖定滑鼠（滑鼠移動＝轉鏡頭）；Esc 解除
    const adv = () => { if (this.story && this.story.cutscene) this.story.advance(); };
    $('dlg').addEventListener('pointerdown', (e) => { e.stopPropagation(); adv(); });
    cv.addEventListener('pointerdown', adv);
    cv.addEventListener('click', () => { if (this.mode === 'select' || (this.story && this.story.cutscene)) return; if (!this.input.touchMode && !document.pointerLockElement && !this.paused && cv.requestPointerLock) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => { this.noPointerLock = true; }); } catch (e) { this.noPointerLock = true; } } });
    document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === cv) this.cam.rotate(-e.movementX * 0.0026 * this.settings.camSens, e.movementY * 0.002); });
    document.addEventListener('pointerlockchange', () => { const locked = document.pointerLockElement === cv; if (this.wasLocked && !locked && !this.paused) this.setPaused(true); this.wasLocked = locked; });
    // 觸控按鈕
    for (const b of document.querySelectorAll('[data-btn]')) {
      const name = b.dataset.btn, hold = b.hasAttribute('data-hold');
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); if (hold) this.input.hold(name, true); else this.input.press(name); });
      const up = (e) => { b.classList.remove('down'); if (hold) this.input.hold(name, false); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    }
    $('btnPause').onclick = () => this.setPaused(true);
    $('fps').addEventListener('click', () => { this.diagOn = !this.diagOn; });
    $('pResume').onclick = () => { if ($('pause').classList.contains('fromMenu')) this.closeMenuSettings(); else this.setPaused(false); };
    $('setOpen').onclick = () => this.openMenuSettings(); // 主畫面（選角）也能開設定
    $('pReset').onclick = () => this.resetScene();
    $('pSafe').onclick = () => this.setSafeMode(!this.safeMode);
    { const QN = { high: '電腦高畫質', medium: '手機中畫質', low: '低階手機效能模式' }, order = ['high', 'medium', 'low'], lab = () => { $('pQuality').textContent = '畫質：' + QN[this.qName] + '（點擊切換）'; }; lab();
      $('pQuality').onclick = () => { this.setQuality(order[(order.indexOf(this.qName) + 1) % 3]); lab(); }; $('pArt').onclick = () => this.artPanel.toggle();
      const hdLab = () => { const on = this.world && this.world.renderProfile === 'hd'; $('pHD').textContent = '第一關畫面：' + (on ? '正式美術' : '流暢') + '（點擊切換）'; }; hdLab();
      $('pHD').onclick = () => { this.setHD(!(this.world && this.world.renderProfile === 'hd')); hdLab(); }; }
    $('pDiag').onclick = () => { this.diagOn = true; this.setPaused(false); };
    $('cReset').onclick = () => this.resetScene();
    $('pSelect').onclick = () => this.openSelect();
    // 離開關卡：回主畫面，神魂不扣（已得到的保留）
    $('btnLeave').onclick = () => this.askLeave(); $('pLeave').onclick = () => this.askLeave();
    $('leaveYes').onclick = () => this.leaveStage(); $('leaveNo').onclick = () => { $('leaveAsk').style.display = 'none'; if (this._leavePaused) this.setPaused(false); };
    $('selStart').onclick = () => this.startStory();
    $('scRetry').onclick = () => this.resetScene();
    $('scSelect').onclick = () => this.openSelect();
    $('tutTfGo').onclick = () => this.closeTutTf(true); $('tutTfOk').onclick = () => this.closeTutTf(false); $('tutCardOk').onclick = () => this.closeTut();
    $('goRetry').onclick = () => this.retryAfterGameOver(); $('goSelect').onclick = () => { ShenHun.set(Math.max(this.stageSouls || 0, FS_RULES.retryMin || 0)); this.openSelect(); };
    $('scNext').onclick = () => this.nextStage();
    // 多人連線大廳
    setupSaveBackup(); $('sbCode').onkeydown = (e) => e.stopPropagation(); // 存檔備份／還原（選角畫面＋暫停選單）
    $('coopOpen').onclick = () => { $('coop').style.display = 'flex'; this.coop.lobbyRefresh(); };
    $('coopClose').onclick = () => { $('coop').style.display = 'none'; };
    $('coopCreate').onclick = async () => { await this.coop.create(); $('coopRoomCode').textContent = (this.coop.code || '').toUpperCase(); };
    $('coopJoin').onclick = async () => { if (await this.coop.join($('coopCode').value)) $('coopRoomCode').textContent = this.coop.code.toUpperCase(); };
    $('coopCode').onkeydown = (e) => { if (e.key === 'Enter') $('coopJoin').click(); e.stopPropagation(); };
    $('coopLeave').onclick = () => this.coop.leave();
    $('coopStart').onclick = () => this.coop.hostStart(this.stageId);
  }
}

applyAdmin(); // GM 編輯器的修改（fengshen.admin.v1）先套用到數值表
Bgm.bindUnlock();
// 先讓主題曲真的開始播放（最多等 1.5 秒），再建立遊戲：建立場景時畫面會忙一下，先開播才不會卡住音樂
function themeStarted() {
  const a = window.__themeAudio; if (!a || !a.paused && a.currentTime > 0) return Promise.resolve();
  return new Promise((r) => { const done = () => r(); a.addEventListener('playing', done, { once: true }); a.addEventListener('error', done, { once: true }); setTimeout(done, a.paused ? 300 : 1500); }); // 被瀏覽器擋住時不等（之後點一下才播）
}
let game;
themeStarted().then(() => {
  game = new FsGame();
  watchAdmin(() => { Bgm.refresh(); game.refreshSkillNames(); if (game.mode === 'select') game.buildSelect(); game.banner('GM 設定已套用', 1.2); });
  window.__fengshen = { game, scene: game.scene, settings: game.settings, get hero() { return game.hero; }, cam: game.cam, input: game.input, cfg: { FS_PLAYER, FS_FX, FS_ANIM, FS_STAGE1, BGM_CONFIG }, Bgm }; // 自動測試用
});
