// 劇情導演共用底層（第一～三關）：對話、過場鏡頭、NPC、同行夥伴 AI、區域推進（結界／伏兵／精英增援）、Boss 戰、結算存檔。
// 每關繼承 StoryBase 並寫自己的 *script()。以 generator 撰寫腳本：每個 yield 回傳一個 (dt) => boolean 等待條件；過場期間鎖定玩家操作、凍結其他妖獸。
import * as THREE from 'three';
import { GlbView, loadModel, attachWeapon } from '../entities/CharacterModels.js';
import { Boss } from '../entities/Boss.js';
import { save, load, KEYS } from '../storage.js';
import { Demon } from '../entities/Demon.js';
import { FS_COMBO } from '../config.js';
import { SOULS, PLAYABLE } from '../souls/SoulCatalog.js';

const $ = (id) => document.getElementById(id);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// 村民／劇情 NPC：GLB 模型＋走到目標點
export class Npc {
  constructor(scene, id, asset, x, z, yaw = 0) {
    this.scene = scene; this.id = id; this.pos = new THREE.Vector3(x, 0, z); this.yaw = yaw; this.target = null; this.speed = 0; this.clip = null;
    this.view = asset ? new GlbView(id, asset, { height: id === 'daji_h' ? 1.75 : 1.7 }) : null;
    this.obj = this.view ? this.view.root : new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 4, 8).translate(0, 0.85, 0), new THREE.MeshLambertMaterial({ color: 0xb89a7a }));
    scene.add(this.obj); this.sync(0);
  }
  play(name, o) { if (this.view) this.view.play(name, o); }
  // 定格：把某段動畫停在指定比例（沒有待機動畫的村民用）
  pose(name, at = 0) { if (!this.view) return; const a = this.view.play(name, { key: name + '@' + at, at, ts: 0, fade: 0.25 }); if (a) a.timeScale = 0; }
  walkTo(x, z, speed, clip, then) { this.target = new THREE.Vector3(x, 0, z); this.speed = speed; this.clip = clip; this.then = then; this.play(clip, { ts: clip === 'Running' ? 1 : 1.1 }); }
  update(dt, world) {
    if (this.target) {
      const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { this.target = null; const f = this.then; this.then = null; f && f(this); }
      else { const s = Math.min(d, this.speed * dt); this.pos.x += dx / d * s; this.pos.z += dz / d * s; this.yaw += angDiff(Math.atan2(dx, dz), this.yaw) * Math.min(1, dt * 10); if (world) world.resolve(this.pos, 0.35); }
    } else if (this.faceTo) this.yaw += angDiff(Math.atan2(this.faceTo.x - this.pos.x, this.faceTo.z - this.pos.z), this.yaw) * Math.min(1, dt * 6);
    this.sync(dt);
  }
  sync(dt) { this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw; if (this.view) this.view.update(dt); }
  dispose() { this.scene.remove(this.obj); }
}

// 同行夥伴（AI，不會受傷）：跟在主角身邊，附近有妖獸就衝上去打
export class Ally {
  constructor(g, id, asset, x, z, name, slot = 0) {
    this.g = g; this.id = id; this.name = name; this.slot = slot; this.pos = new THREE.Vector3(x, 0, z); this.yaw = Math.PI; this.cd = 0.5; this.active = false; this.n = 0; this.hitAt = -1; this.target = null;
    this.view = asset ? new GlbView(id, asset, { height: 1.8 }) : null;
    const S = PLAYABLE.map((k) => SOULS[k]).find((x) => x.models && x.models.human === id); if (this.view && S) attachWeapon(this.view, S.models.weapon); // 夥伴拿自己的武器（武器模型載好後掛上）
    this.obj = this.view ? this.view.root : new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.1, 4, 8).translate(0, 0.85, 0), new THREE.MeshLambertMaterial({ color: 0xffb070 }));
    g.scene.add(this.obj); this.fs = { state: 'idle', speedNow: 0, grounded: true, t: 0, comboIdx: 0, combo: FS_COMBO, actionId: 0 }; this.sync(0);
  }
  update(dt, frozen) {
    const g = this.g, h = g.hero, f = this.fs; f.t += dt; this.cd -= dt;
    if (f.state === 'attack') {
      if (this.hitAt >= 0 && f.t >= this.hitAt) { this.hitAt = -1; const e = this.target; if (e && e.alive && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < 3.4) { const dir = new THREE.Vector3(e.pos.x - this.pos.x, 0, e.pos.z - this.pos.z).normalize(); e.takeHit(Math.round(this.atk * (0.85 + Math.random() * 0.3)), false, dir, 3, 0.3, false, g); g.fx.slash(this.pos, this.yaw, 2.6, 150, 0xffd0a0); } }
      if (f.t >= 0.5) { f.state = 'idle'; f.t = 0; }
    } else if (!frozen && this.active) {
      let best = null, bd = 16; for (const e of g.enemies) { if (!e.alive || e.state === 'intro') continue; const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z); if (d < bd && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < 24) { bd = d; best = e; } }
      this.target = best; let tx, tz, stop;
      if (best) { tx = best.pos.x; tz = best.pos.z; stop = 1.6 + (best.radius || 0.5); }
      else { const by = h.yaw + Math.PI * [0.75, -0.75, 0.9, -0.9, -0.45][this.slot % 5], rr = this.slot === 4 ? 1.9 : this.slot >= 2 ? 3.6 : 2.6; tx = h.pos.x + Math.sin(by) * rr; tz = h.pos.z + Math.cos(by) * rr; stop = 1.2; } // 多名夥伴分站主角身後左右
      const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
      if (d > stop) { const sp = d > 8 ? 7.6 : best ? 6 : 4.6; this.pos.x += dx / d * Math.min(d, sp * dt); this.pos.z += dz / d * Math.min(d, sp * dt); this.yaw += angDiff(Math.atan2(dx, dz), this.yaw) * Math.min(1, dt * 10); f.state = 'move'; f.speedNow = sp; }
      else { if (best) this.yaw += angDiff(Math.atan2(dx, dz), this.yaw) * Math.min(1, dt * 12); f.state = 'idle'; f.speedNow = 0;
        if (best && this.cd <= 0) { f.state = 'attack'; f.t = 0; f.comboIdx = this.n++ % 3; f.actionId++; this.cd = 0.95; this.hitAt = 0.18; } }
      if (Math.hypot(h.pos.x - this.pos.x, h.pos.z - this.pos.z) > 30) { this.pos.set(h.pos.x + 2, 0, h.pos.z + 2); } // 走太遠就瞬移回主角身邊
      g.world.resolve(this.pos, 0.45);
    } else if (f.state !== 'attack') { f.state = this.walkTo ? 'move' : 'idle'; }
    this.sync(dt);
  }
  get atk() { return 15; }
  sync(dt) { this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw; if (this.view) this.view.animate(this.fs, dt); }
  dispose() { this.g.scene.remove(this.obj); }
}

export const sleep = (s) => { let t = 0; return (dt) => (t += dt) >= s; };

export class StoryBase {
  // cfg：關卡資料（FS_STAGE1/2/3：roamers、areas、boss）；key：存檔用（stage1/stage2/stage3）
  constructor(game, cfg, key) {
    this.cfg = cfg; this.key = key;
    this.g = game; this.phase = 'intro'; this.cutscene = false; this.freeze = false; this.npcs = []; this.co = null; this.wait = null;
    this.speed = /[?&]fast=1/.test(location.search) ? 20 : 1; // 自動測試：對話快轉
    this.kills = 0; this.time = 0; this.cam = null; this.scripted = new Set(); this.boss = null; this.stepCmd = null; this.allies = [];
    const s = game.soul; this.P = s.displayName; this.isDaji = s.id === 'daji'; this.honor = { daji: '仙子', nezha: '小神仙' }[s.id] || '大人';
  }
  start() { this.run(this.script()); }
  run(gen) { this.co = gen; this.wait = null; }
  tick(dt) { for (let n = 0; this.co && n < 20; n++) { if (this.wait && !this.wait(dt)) return; dt = 0; const r = this.co.next(); if (r.done) { this.co = null; return; } this.wait = r.value || null; } }

  // ---- UI ----
  setObjective(text) { const o = $('obj'); o.textContent = text ? '◆ ' + text : ''; o.style.display = text ? 'block' : 'none'; }
  setCutscene(on) { this.cutscene = on; document.body.classList.toggle('cutscene', on); if (!on) { this.cam = null; this.stepCmd = null; } }
  say(who, text, side = 'l') {
    const d = $('dlg'); this.barkT = 0; $('dlgName').textContent = who; $('dlgText').textContent = text; d.className = 'ui show ' + side; this.advanced = false; let t = 0;
    const auto = Math.max(3.2, text.length * 0.16) / this.speed;
    return (dt) => { t += dt; if (this.advanced || t > auto) { d.className = 'ui'; return true; } return false; };
  }
  // 戰鬥中的喊話：不暫停、不等待，幾秒後自動消失
  bark(who, text, sec = 2.6, side = 'r') { const d = $('dlg'); $('dlgName').textContent = who; $('dlgText').textContent = text; d.className = 'ui show ' + side; this.barkT = sec; }
  advance() { if ($('dlg').classList.contains('show')) this.advanced = true; }
  banner(t, s) { this.g.banner(t, s); }

  // ---- 區域：進入 → 伏兵 → 清空（→ 精英增援 → 清空）→ 結界解除 ----
  *runArea(i) {
    const A = this.cfg.areas[i], g = this.g, h = g.hero; this.area = A; this.phase = 'area:' + A.id;
    if (h.pos.z > A.zone[1] - 3) { this.setObjective(`前往${A.name}`); yield () => h.pos.z < A.zone[1] - 3; }
    if (A.respawn) h.spawn.set(A.respawn[0], 0, A.respawn[1]);
    this.banner(A.name, 1.4); this.areaActive = true; this.hzT = 1.2; // 區域危險：進場不久就開始
    const waves = A.waves || [], enter = waves.filter((w) => w.at !== 'clear'), after = waves.filter((w) => w.at === 'clear');
    for (const W of enter) this.spawnWave(W);
    if (A.type === 'destroy') yield* this.areaDestroy(A);
    else if (A.type === 'survive') yield* this.areaSurvive(A);
    else if (A.type === 'miniboss') { yield* this.clearZone(A); yield* this.areaMiniboss(A); }
    for (const W of after) { yield* this.clearZone(A); yield sleep(0.8); this.spawnWave(W); }
    yield* this.clearZone(A);
    this.areaActive = false; this.removeBarrier(i); this.banner('結界解除', 1.4); g.fx.sound('ready');
    yield sleep(0.6);
  }
  // ---- 區域玩法：摧毀封印碑（碑在的時候墳裡會不斷爬出妖）----
  *areaDestroy(A) {
    const g = this.g, h = g.hero, W = g.world;
    const ST = A.steleType || 'stele';
    this.steles = A.steles.map(([x, z]) => {
      const e = new Demon(g.scene, ST, x, z); e.yaw = 0; g.enemies.push(e); if (g.safeMode) g.toBasic(e.v.g); const r = e.T.radius * 0.85;
      e.box = { minX: x - r, maxX: x + r, minZ: z - r * 0.6, maxZ: z + r * 0.6 }; W.boxes.push(e.box); g.fx.pillar({ x, z }, e.T.accent || 0xff3a5a); return e;
    });
    let riseT = 2, total = this.steles.length;
    const graves = (A.rise && A.rise.points) || (W.graves || []).filter(([x, z]) => z >= A.zone[0] && z <= A.zone[1]);
    yield (dt) => {
      for (const e of this.steles) if (!e.alive && e.box) { const k = W.boxes.indexOf(e.box); if (k >= 0) W.boxes.splice(k, 1); e.box = null; this.onSteleBroken(e); }
      const left = this.steles.filter((e) => e.alive).length;
      this.setObjective(`${A.name}：${A.objective} ${total - left} / ${total}`);
      if (left === 0) return true;
      const R = A.rise; riseT -= dt;
      if (R && riseT <= 0 && graves.length) {
        riseT = R.every; const alive = this.zoneFoes(A).filter((e) => !e.T.static).length;
        if (alive < R.max) {
          const near = graves.filter(([x, z]) => Math.hypot(x - h.pos.x, z - h.pos.z) < 28), pool = near.length ? near : graves;
          const [x, z] = pool[Math.floor(Math.random() * pool.length)], t = R.pool[Math.floor(Math.random() * R.pool.length)];
          this.spawnAt(t, x, z + (A.rise.points ? 0 : 2.4), true);
        }
      }
      return false;
    };
    this.banner(A.doneText || `${A.objective}　完成！`, 1.6);
  }
  onSteleBroken(e) { const g = this.g, c = e.T.accent || 0xff3a5a; g.fx.shock(e.pos, 6, c); g.fx.pfx.play(e.T.cart ? 'flamePillar' : 'bigBoom', e.pos, { size: 1.2 }); g.fx.vfx.death(e.pos, c); g.shake(0.5); g.fx.sound('transform'); this.banner(e.T.name + (e.T.cart ? '燒毀！' : '碎裂！'), 1.2); }
  // 單隻出場（墳裡爬出／宮門衝出）
  spawnAt(t, x, z, rise) {
    const g = this.g, e = new Demon(g.scene, t, x, z); e.T = { ...e.T, aggro: Math.max(e.T.aggro, 34), leash: Math.max(e.T.leash, 60) }; e.setState('chase'); e.cd = 1 + Math.random();
    g.enemies.push(e); if (g.safeMode) g.toBasic(e.v.g);
    if (rise) { g.fx.vfx.dust({ x, y: 0, z }); g.fx.pfx.play('poof', { x, y: 0, z }, { size: 0.9 }); } else g.fx.pillar({ x, z }, 0xff6a4a);
    return e;
  }
  // ---- 區域玩法：守住 duration 秒（每 every 秒從 gates 出兵）----
  *areaSurvive(A) {
    const g = this.g; this.surviveT = A.duration; let nextT = 1.5;
    yield (dt) => {
      this.surviveT -= dt; nextT -= dt;
      const foes = this.zoneFoes(A).length;
      this.setObjective(`${A.name}：${A.objective}　剩 ${Math.max(0, Math.ceil(this.surviveT))} 秒（妖軍 ${foes}）`);
      if (this.surviveT <= 0) return true;
      if (nextT <= 0) {
        nextT = A.every;
        if (foes < A.max) { const late = this.surviveT < A.duration * 0.4; for (let k = 0; k < A.perWave + (late ? 1 : 0); k++) { const [x, z] = A.gates[Math.floor(Math.random() * A.gates.length)], t = A.pool[Math.floor(Math.random() * A.pool.length)]; this.spawnAt(t, x + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 3); } g.fx.sound('orb'); }
      }
      return false;
    };
    this.surviveT = 0; this.banner('守住了！', 1.6); g.fx.sound('ready');
  }
  // ---- 區域玩法：中頭目 ----
  *areaMiniboss(A) {
    const g = this.g, M = A.miniboss;
    const mb = this.miniboss = this.spawnBoss(M.kind, M.name, M.pos[0], M.pos[1]);
    if (this.minibossIntro) yield* this.minibossIntro(mb); else this.banner(M.name, 2);
    this.setCutscene(false); this.freeze = false; mb.setState('chase'); mb.cd = 1.2;
    $('boss').style.display = 'block'; $('bossName').textContent = mb.name;
    yield () => { this.setObjective(`${A.name}：擊敗 ${mb.name}`); return !mb.alive; };
    yield sleep(1.2); $('boss').style.display = 'none'; this.boss = null; this.miniboss = null;
    if (this.minibossOutro) yield* this.minibossOutro(mb);
  }
  zoneFoes(A) { return this.g.enemies.filter((e) => e.alive && !e.isBoss && e.pos.z >= A.zone[0] - 1 && e.pos.z <= A.zone[1] && Math.abs(e.pos.x) < 34); }
  *clearZone(A) {
    yield () => {
      const f = this.zoneFoes(A), n = f.length;
      this.setObjective(`${A.name}：${A.objective}（剩 ${n} 隻）`);
      if (n > 0 && n <= 3) for (const e of f) if (!e.hunting) { e.hunting = true; e.T = { ...e.T, aggro: 90, leash: 220 }; if (e.state === 'patrol' || e.state === 'return') e.setState('chase'); } // 剩下幾隻主動現身
      return n === 0;
    };
  }
  spawnWave(W) {
    const g = this.g; if (W.text) this.banner(W.text, 1.6);
    for (const [t, x, z] of W.spawns || []) {
      const e = new Demon(g.scene, t, x, z); e.T = { ...e.T, aggro: Math.max(e.T.aggro, 30), leash: Math.max(e.T.leash, 45) }; e.setState('chase'); e.cd = 0.8 + Math.random();
      g.enemies.push(e); g.fx.pillar({ x, z }, e.T.base ? 0xff6a4a : 0xb04a8a); if (g.safeMode) g.toBasic(e.v.g);
    }
    g.fx.sound('orb');
  }
  // 結界：橫跨整張地圖的光牆＋碰撞（清空區域才解除）
  makeBarrier(z) {
    const g = this.g, grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(170, 7), mat); wall.position.set(0, 3.5, z); grp.add(wall);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(170, 0.12), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); l.position.set(0, 1 + k * 2.4, z); grp.add(l); }
    g.scene.add(grp); const box = { minX: -200, maxX: 200, minZ: z - 0.4, maxZ: z + 0.4, barrier: true }; g.world.boxes.push(box);
    return { grp, box, mat, on: true, z };
  }
  removeBarrier(i) { const b = this.barriers && this.barriers[i]; if (!b || !b.on) return; b.on = false; this.g.scene.remove(b.grp); const k = this.g.world.boxes.indexOf(b.box); if (k >= 0) this.g.world.boxes.splice(k, 1); }
  debugClearArea() { const A = this.area; if (!A) return 0; if (this.surviveT > 0) this.surviveT = 0.01; if (this.miniboss && this.miniboss.alive && this.miniboss.state !== 'intro') this.miniboss.takeHit(1e6, false, { x: 0, y: 0, z: 1 }, 0, 0, true, this.g); const f = this.zoneFoes(A); for (const e of f) e.takeHit(1e6, false, { x: 0, y: 0, z: 1 }, 0, 0, true, this.g); return f.length; }
  bgmScene() { return this.key || 'stage1'; } // 每關一首曲子
  *asset(id, quiet) { let a = null, done = false; loadModel(id).then((x) => { a = x; done = true; }, () => { done = true; }); yield () => done; return a; }
  addNpc(id, asset, x, z, yaw) { const n = new Npc(this.g.scene, id, asset, x, z, yaw); this.npcs.push(n); if (!asset) n.obj.visible = true; if (n.view && id === 'daji_h') n.idleRig = true; return n; }
  showBeacon(on) {
    if (on && !this.beacon) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(this.beaconPos.x, 30, this.beaconPos.z); this.g.scene.add(m); this.beacon = m;
    }
    if (this.beacon) this.beacon.visible = on;
  }
  finish() {
    this.setCutscene(false); this.freeze = true; this.phase = 'clear';
    const sec = Math.round(this.time), prev = load(KEYS.progress, {}), K = this.key, old = prev[K];
    const best = old && old.bestTime ? Math.min(old.bestTime, sec) : sec;
    const carried = !!this.g.coopCarried; // 連線被帶進自己還沒解鎖的關卡：神魂照拿，但不寫通關紀錄（不會跳關解鎖、角色加入／覺醒）
    if (!carried) save(KEYS.progress, { ...prev, [K]: { cleared: true, bestTime: best, soul: this.g.soul.id } });
    if (carried) { const el = $('scUnlock'); if (el) { el.style.display = ''; el.textContent = '（連線協力：你還沒解鎖這一關，通關紀錄不計入你的存檔，神魂照拿）'; } } else { const n = +String(K).replace('stage', ''), el = $('scUnlock'), joined = (old && old.cleared) ? [] : PLAYABLE.filter((id) => SOULS[id].unlockStage === n && SOULS[id].available); const woke = (old && old.cleared) ? [] : PLAYABLE.filter((id) => SOULS[id].awakenStage === n && SOULS[id].available && (joined.includes(id) || !this.g.isUnlocked || this.g.isUnlocked(id))); // 獸神化覺醒
      const txt = joined.map((id) => `✦ ${SOULS[id].displayName} 加入！\n${SOULS[id].joinLine || ''}\n（回到選角畫面即可使用）`).concat(woke.map((id) => `✦ ${SOULS[id].displayName} 覺醒獸神化：${SOULS[id].formNames[2]}！\n${SOULS[id].awakenLine || ''}\n（按 H 獸神化，消耗 2 單位神魂）`));
      if (el) { el.style.display = txt.length ? '' : 'none'; el.textContent = txt.join('\n'); } }
    this.g.onStageClear && this.g.onStageClear(K);
    $('scTime').textContent = `${Math.floor(sec / 60)} 分 ${sec % 60} 秒`; $('scKills').textContent = this.kills; $('scBest').textContent = `${Math.floor(best / 60)} 分 ${best % 60} 秒`;
    $('stageClear').style.display = 'flex';
  }
  // ---- Boss 戰（第二、三關共用）----
  spawnBoss(kind, name, x, z, asset = null) { const g = this.g, boss = this.boss = new Boss(g.scene, x, z, asset, { kind, name }); boss.yaw = 0; boss.setState('intro'); g.enemies.push(boss); if (g.safeMode) g.toBasic(boss.g); return boss; }
  *fightBoss(boss, checkpoint) {
    const g = this.g, h = g.hero;
    this.setCutscene(false); this.freeze = false; this.phase = 'boss'; g.cam.yaw = 0;
    h.spawn.set(checkpoint[0], 0, checkpoint[1]); boss.setState('chase'); boss.cd = 1.2;
    this.setObjective('擊敗 ' + boss.name); $('boss').style.display = 'block'; $('bossName').textContent = boss.name;
    yield () => !boss.alive;
    this.phase = 'outro'; this.setObjective(''); yield sleep(2.4); $('boss').style.display = 'none';
  }
  // ---- 多 Boss 同時戰（三霄、誅仙四劍）：血條顯示總和，倒下一位其餘暴怒 ----
  *fightBosses(list, checkpoint, title) {
    const g = this.g, h = g.hero; this.bosses = list; this.boss = list[0]; this.bossTitle = title;
    this.setCutscene(false); this.freeze = false; this.phase = 'boss'; g.cam.yaw = 0; h.spawn.set(checkpoint[0], 0, checkpoint[1]);
    list.forEach((b, i) => { b.setState('chase'); b.cd = 1.2 + i * 0.7; });
    $('boss').style.display = 'block'; let down = 0;
    yield () => {
      const alive = list.filter((b) => b.alive); this.boss = alive[0] || list[0];
      if (list.length - alive.length > down) { down = list.length - alive.length; for (const b of alive) b.enrage(g); const dead = list.find((b) => !b.alive && !b._downSaid); if (dead) { dead._downSaid = true; this.onBossDown && this.onBossDown(dead, alive); } }
      $('bossName').textContent = `${title}（剩 ${alive.length}）`; this.setObjective(`擊敗 ${title}：` + alive.map((b) => b.name).join('、'));
      return alive.length === 0;
    };
    this.phase = 'outro'; this.setObjective(''); yield sleep(2.4); $('boss').style.display = 'none';
  }
  // ---- 區域危險（area.hazard）：主角附近隨機出現預警圈，延遲後爆發（落雷／水柱／火箭／沙暴／劍雨／天光）----
  updateHazards(dt) {
    const g = this.g, h = g.hero, Hz = this.areaActive && this.area && this.area.hazard; this.hazards = this.hazards || [];
    if (Hz && !this.freeze && !this.cutscene && h.alive) {
      this.hzT = (this.hzT ?? Hz.every) - dt;
      if (this.hzT <= 0) {
        this.hzT = Hz.every * (0.7 + Math.random() * 0.6); const a = Math.random() * Math.PI * 2, r = Math.random() < 0.4 ? 0 : 1 + Math.random() * 3;
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 1, 36), new THREE.MeshBasicMaterial({ color: { bolt: 0xffe14a, geyser: 0x3a8aff, fire: 0xff5a2a, sand: 0xd8b060, sword: 0xff3a5a, light: 0xffffff }[Hz.kind] || 0xff3a3a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; const x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r; ring.position.set(x, 0.09, z); g.scene.add(ring);
        this.hazards.push({ x, z, t: 0, Hz, ring });
      }
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const q = this.hazards[i], H2 = q.Hz; q.t += dt; const k = Math.min(1, q.t / H2.delay);
      q.ring.material.opacity = 0.25 + k * 0.5; q.ring.scale.setScalar(H2.radius * (0.4 + 0.6 * k));
      if (q.t >= H2.delay) {
        const p = { x: q.x, y: 0, z: q.z }, P = g.fx.pfx, V = g.fx.vfx;
        if (H2.kind === 'bolt') { V.strike(p); P.play('thunderStrike', p, { speed: 1.6, size: 0.8 }); if (g.world.strike) g.world.strike(q.x, q.z); }
        else if (H2.kind === 'geyser') { V.water(p, H2.radius); P.play('geyser', p, { speed: 1.5, size: 0.9 }); }
        else if (H2.kind === 'fire') P.play('flamePillar', p, { speed: 1.6, size: 0.8 });
        else if (H2.kind === 'sand') { V.dust(p); P.play('slam', p, { speed: 1.6, size: 0.8 }); }
        else if (H2.kind === 'sword') { P.play('smite', p, { speed: 1.6, size: 0.8 }); V.hit(p, 0xff6a8a); }
        else P.play('holyPillar', p, { speed: 1.6, size: 0.8 });
        g.fx.shock(p, H2.radius, q.ring.material.color.getHex());
        if (h.alive && Math.hypot(h.pos.x - q.x, h.pos.z - q.z) < H2.radius + h.radius && h.pos.y < 1.5) h.receiveHit(H2.atk, p, g);
        g.scene.remove(q.ring); q.ring.geometry.dispose(); this.hazards.splice(i, 1);
      }
    }
  }
  // 清掉 Boss 場地附近的小妖（Boss 登場前）
  clearNear(x, z, r) { for (const e of this.g.enemies) if (e.alive && !e.isBoss && Math.hypot(e.pos.x - x, e.pos.z - z) < r) { e.alive = false; e.v.g.visible = false; e.v.ring.material.opacity = 0; } }
  addAlly(id, asset, x, z, name) { const a = new Ally(this.g, id, asset, x, z, name, this.allies.length); this.allies.push(a); return a; }
  // 同行隊伍：已加入的夥伴（排除玩家自己操作的角色），回傳 [[模型 id, 名字]…]
  party(list = ['yangjian', 'nezha', 'leizhenzi'], max = 3) {
    const N = { yangjian: '楊戩', daji: '妲己', nezha: '哪吒', leizhenzi: '雷震子', aobing: '敖丙', huangtianhua: '黃天化' }, me = this.g.soul.id;
    return list.filter((id) => id !== me).slice(0, max).map((id) => [id + '_h', N[id]]);
  }
  // ---- 遊戲事件 ----
  onKill(e) { this.kills++; if (this.phase === 'defend' && this.chasers && this.chasers.includes(e)) { this.defendKills++; this.setObjective(`擊退追殺村民的妖獸 ${this.defendKills} / 3`); } }
  // 過場中由劇情驅動主角走位
  overrideCmd(cmd) {
    if (!this.cutscene) return cmd;
    const c = { mx: 0, mz: 0, runStick: false, attack: false, dodge: false, jump: false, block: false, skill: -1, lock: false, transform: false, reset: false, pause: cmd.pause };
    if (this.stepCmd) { const h = this.g.hero, dx = this.stepCmd.to.x - h.pos.x, dz = this.stepCmd.to.z - h.pos.z, d = Math.hypot(dx, dz); if (d > 0.4) { c.mx = dx / d; c.mz = dz / d; } }
    return c;
  }
  update(dt) {
    if (this.phase !== 'clear') this.time += dt;
    if (this.barkT > 0 && (this.barkT -= dt) <= 0) $('dlg').className = 'ui';
    this.tick(dt);
    for (const n of this.npcs) n.update(dt, this.g.world);
    for (const n of this.npcs) if (n.view && n.view.rig && !n.target) n.view.animate({ state: this.npcTalk === n ? 'talk' : 'idle', speedNow: 0, grounded: true, t: 0 }, dt); // 沒有動畫的模型（凡身妲己）
    for (const a of this.allies) a.update(dt, this.freeze);
    this.updateHazards(dt);
    // 追兵：過場中跟在村女後方
    if (this.chasers && this.scripted.size) {
      const w = this.npcs[1];
      for (const e of this.chasers) {
        if (!this.scripted.has(e)) continue;
        if (this.chaseOn && w) { const dx = w.pos.x - e.pos.x, dz = w.pos.z - e.pos.z, d = Math.hypot(dx, dz); if (d > 6) { e.pos.x += dx / d * 4.6 * dt; e.pos.z += dz / d * 4.6 * dt; e.yaw = Math.atan2(dx, dz); e.state = 'patrol'; } else e.state = 'idle'; }
        else e.state = 'idle';
        e.bob += dt; e.sync(dt);
      }
    }
    if (this.freeze) for (const b of this.bosses || (this.boss ? [this.boss] : [])) if (b.state === 'intro') b.update(dt, this.g);
    if (this.barriers) for (const b of this.barriers) if (b.on) b.mat.opacity = 0.18 + Math.sin(this.time * 2.4 + b.box.minZ) * 0.07;
    if (this.beacon) this.beacon.material.opacity = 0.25 + Math.sin(this.time * 3) * 0.1;
    if (this.boss && $('boss').style.display === 'block') { $('bossFill').style.width = (this.bosses ? this.bosses.reduce((a, b) => a + b.hp, 0) / this.bosses.reduce((a, b) => a + b.hpMax, 0) : this.boss.hp / this.boss.hpMax) * 100 + '%'; $('bossPhase').textContent = this.boss.phase >= 2 ? (this.boss.phase === 3 ? '第三階段・' : '第二階段・') + (this.boss.PT.name || '') : ''; }
  }
  dispose() {
    for (const q of this.hazards || []) this.g.scene.remove(q.ring); this.hazards = [];
    for (const n of this.npcs) n.dispose(); this.npcs = []; for (const a of this.allies) a.dispose(); this.allies = []; if (this.barriers) this.barriers.forEach((b, i) => this.removeBarrier(i)); this.showBeacon(false); if (this.beacon) this.g.scene.remove(this.beacon);
    this.co = null; this.setCutscene(false); this.setObjective(''); $('boss').style.display = 'none'; $('dlg').className = 'ui'; $('stageClear').style.display = 'none';
  }
}
