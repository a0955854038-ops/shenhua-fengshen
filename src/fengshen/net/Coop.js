// 四人連線合作模式（房主權威）：
// ・房主（最早進房的人）跑劇情、妖怪 AI、Boss；每秒約 12 次把「妖怪／Boss 位置狀態＋畫面提示」放進自己的 presence。
// ・其他玩家（最多 3 人）只跑自己的角色；看到的妖怪是房主狀態的「傀儡」（內插移動）。
//   打到妖怪 → 送 hit 事件給房主扣血；房主的妖怪打到別人 → 送 dmg 事件給被打的人自己扣血（格擋、閃避照樣有效）。
// ・房主的妖怪會挑最近的玩家攻擊（g.players／g.targetOf）。Boss 預警圈、彈幕、招式特效都會同步。
// ・晚加入的人：房主 presence 裡有目前關卡（run），進房就會自動進到同一關。
import * as THREE from 'three';
import { NetSession } from './Net.js';
import { SOULS } from '../souls/SoulCatalog.js';
import { makeView, loadModel } from '../entities/CharacterModels.js';
import { Demon } from '../entities/Demon.js';
import { Boss } from '../entities/Boss.js';
import { FS_BOSS, FS_COMBO, FS_RULES } from '../config.js';
import { StoryBase } from '../story/StoryBase.js';

const $ = (id) => document.getElementById(id);
export const MAX_PLAYERS = 4;
const STATES = ['idle', 'move', 'attack', 'skill', 'dodge', 'hurt', 'dead', 'transform'];
const COLORS = ['#ffd34a', '#7ad8ff', '#ff7ab0', '#8aff8a'];
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

// 其他玩家的角色（畫面上的分身；房主端同時當作妖怪的攻擊目標）
class RemotePlayer {
  constructor(coop, peer) { this.coop = coop; this.g = coop.g; this.peer = peer; this.pos = new THREE.Vector3(0, 0, 9999); this.yaw = 0; this.radius = 0.5; this.alive = false; this.soul = null; this.root = new THREE.Group(); this.g.scene.add(this.root); this.fs = { state: 'idle', speedNow: 0, grounded: true, t: 0, comboIdx: 0, combo: FS_COMBO, actionId: 0, skill: null }; this.target = new THREE.Vector3(); this.seen = false; }
  async setSoul(id, divine) {
    const key = id + (divine ? ':d' : ':h'); if (this.key === key || this.loading === key) return; this.loading = key;
    const S = SOULS[id]; if (!S) return; const M = S.models, mid = divine ? M.divine : M.human;
    const v = await makeView(mid, { height: divine ? S.transformed.height : 1.8, weapon: (divine ? (M.weaponDivine ?? M.weapon) : M.weapon) || false }).catch(() => null);
    if (this.loading !== key || this.disposed) return;
    if (this.view) this.root.remove(this.view.root); this.view = v; this.key = key; this.soul = S; this.fs.combo = S.combo || FS_COMBO; if (v) { this.root.add(v.root); if (this.g.safeMode) this.g.toBasic(v.root); }
    this.tag(S.displayName);
  }
  tag(name) {
    if (this.label) this.root.remove(this.label);
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); const i = this.coop.indexOf(this.peer);
    x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.75)'; const t = `P${i + 1} ${name}`; x.strokeText(t, 128, 42); x.fillStyle = COLORS[i % 4]; x.fillText(t, 128, 42);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, fog: false })); sp.scale.set(2.2, 0.55, 1); sp.position.y = 2.35; sp.renderOrder = 999; this.label = sp; this.root.add(sp);
  }
  apply(h) { // presence.h：[x,y,z,yaw,狀態,速度,連段,動作序號,技能種類,旗標,hp,hpMax]
    if (!h) { this.alive = false; this.root.visible = false; return; }
    const [x, y, z, yaw, st, sp, ci, aid, sk, fl, hp, hpMax] = h;
    this.target.set(x, y, z); if (!this.seen) { this.pos.copy(this.target); this.yaw = yaw; this.seen = true; }
    this.tyaw = yaw; this.alive = hp > 0; this.hp = hp; this.hpMax = hpMax; this.root.visible = true;
    const f = this.fs, ns = STATES[st] || 'idle'; if (f.actionId !== aid || f.state !== ns) f.t = 0; f.state = ns; f.speedNow = sp; f.comboIdx = Math.max(0, ci); f.actionId = aid;
    f.skill = ns === 'skill' ? { dash: sk === 1, multiHit: sk === 2, ring: sk === 4, dur: 0.6, hitStart: 0.1, hitEnd: 0.4 } : null;
    f.divine = !!(fl & 1); f.blocking = !!(fl & 2); f.grounded = !(fl & 4); f.gliding = !!(fl & 8); f.running = sp > 6;
  }
  update(dt) {
    const k = Math.min(1, dt * 12); this.pos.lerp(this.target, k); this.yaw = angLerp(this.yaw, this.tyaw || 0, k); this.fs.t += dt;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    if (this.view) { this.view.root.position.set(0, 0, 0); this.view.root.rotation.set(0, 0, 0); this.view.animate(this.fs, dt); }
  }
  // 房主端：妖怪打到這位玩家 → 通知他自己扣血
  receiveHit(atk, from) { if (!this.alive) return 0; this.coop.net.emit('dmg', { a: Math.round(atk), x: r1(from.x), z: r1(from.z) }, this.peer); return 1; }
  dispose() { this.disposed = true; this.g.scene.remove(this.root); }
}

// 一般玩家的劇情：不跑腳本，只顯示房主送來的對話、目標、Boss 血條、結界
class FollowStory extends StoryBase {
  constructor(g, cfg, key) { super(g, cfg, key); this.barMap = new Map(); }
  start() { this.g.hero.pos.copy(this.g.world.spawn); }
  update(dt) { if (this.phase !== 'clear') this.time += dt; }
  overrideCmd(cmd) { return cmd; }
  syncBarriers(zs) {
    const want = new Set(zs || []);
    for (const [z, b] of this.barMap) if (!want.has(z)) { this.g.scene.remove(b.grp); const k = this.g.world.boxes.indexOf(b.box); if (k >= 0) this.g.world.boxes.splice(k, 1); this.barMap.delete(z); }
    for (const z of want) if (!this.barMap.has(z)) this.barMap.set(z, this.makeBarrier(z));
  }
  dispose() { this.syncBarriers([]); super.dispose(); }
}

export class Coop {
  constructor(g) { this.g = g; this.net = null; this.remotes = new Map(); this.puppets = new Map(); this.nid = 0; this.orbQ = []; this.runN = 0; this.uiT = 0; this.bannerSeq = 0; }
  get active() { return !!this.net; }
  get inRun() { return this.active && this.g.mode === 'story'; }
  // 玩家名單：依進房時間排序，前 4 位是玩家
  roster() { if (!this.net) return []; return this.net.peers().filter((p) => p.p && p.p.jt).sort((a, b) => a.p.jt - b.p.jt || (a.peer < b.peer ? -1 : 1)); }
  players4() { return this.roster().slice(0, MAX_PLAYERS); }
  indexOf(peer) { return this.players4().findIndex((p) => p.peer === peer); }
  get isHost() { const R = this.players4(); return !this.net || !R.length || R[0].isMe; }
  get isGuest() { return this.active && !this.isHost; }
  get amPlayer() { return this.indexOf(this.net && this.net.me) >= 0 || this.players4().some((p) => p.isMe); }
  hostPeer() { return this.players4()[0]; }

  // ---- 大廳 ----
  async join(code) {
    code = String(code || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8); if (!code) return false;
    this.leave(); this.status('連線中…');
    const n = await NetSession.open(code); if (!n) { this.status('無法連線：在 claude.ai 上玩需要登入並被分享這個遊戲；自架網站請確認連線伺服器已啟動。'); return false; }
    this.net = n; this.code = code; n.set({ soul: this.g.soul.id }); n.onPeers = () => this.lobbyRefresh();
    n.on('dmg', (d) => { if (this.g.hero.alive) this.g.hero.receiveHit(d.a, { x: d.x, z: d.z }, this.g); });
    n.on('hit', (d, peer) => this.onRemoteHit(d, peer));
    n.on('orb', (d) => this.onOrbs(d));
    n.on('bfx', (d) => this.onBossFx(d));
    n.on('next', () => this.onNextRequest());
    clearInterval(this.followTimer); this.followTimer = setInterval(() => { if (document.hidden) this.follow(); }, 1000); // 分頁在背景時（畫面不更新）也要跟著房主換關
    this.status(`已進入房間 ${code.toUpperCase()}（${n.kind === 'room' ? 'claude.ai 連線' : '自架伺服器'}）`); this.lobbyRefresh(); return true;
  }
  create() { const c = Math.random().toString(36).slice(2, 6); $('coopCode').value = c.toUpperCase(); return this.join(c); }
  leave() {
    if (!this.net) return; clearInterval(this.followTimer); this.net.close(); this.net = null;
    for (const r of this.remotes.values()) r.dispose(); this.remotes.clear(); this.clearPuppets();
    if (this.g.story instanceof FollowStory) this.g.openSelect();
    this.lobbyRefresh(); this.status('已離開房間');
  }
  status(t) { const e = $('coopStatus'); if (e) e.textContent = t; }
  lobbyRefresh() {
    const L = $('coopList'); if (!L) return; L.innerHTML = '';
    const R = this.roster();
    R.forEach((p, i) => { const li = document.createElement('li'); const S = SOULS[p.p.soul]; li.textContent = `${i < MAX_PLAYERS ? 'P' + (i + 1) : '觀戰'}　${S ? S.displayName : '…'}${i === 0 ? '（房主）' : ''}${p.isMe ? '　← 你' : ''}`; li.style.color = COLORS[i % 4]; L.appendChild(li); });
    const inRoom = this.active; $('coopIn').style.display = inRoom ? '' : 'none'; $('coopOut').style.display = inRoom ? 'none' : '';
    $('coopStart').style.display = inRoom && this.isHost ? '' : 'none'; $('coopWait').style.display = inRoom && !this.isHost ? '' : 'none';
    $('coopStart').textContent = `開始連線：${this.g.stageName()}（${Math.min(R.length, MAX_PLAYERS)} 人）`;
    $('coopBadge').textContent = inRoom ? `連線中 ${this.code.toUpperCase()}・${Math.min(R.length, MAX_PLAYERS)}/${MAX_PLAYERS}` : ''; $('coopBadge').style.display = inRoom ? 'block' : 'none';
    if (inRoom && R.length > MAX_PLAYERS && !this.amPlayer) this.status('房間已滿（最多 4 人），你目前是觀戰');
  }
  // 房主開始一關（大家跟進）
  hostStart(stage) { if (!this.isHost || !this.net) return; this.runN++; this.net.set({ run: { st: stage, n: this.runN } }); this.myRun = this.runN; this.g.startCoopStage(stage, true); }

  // ---- 每幀 ----
  update(dt) {
    const n = this.net; if (!n) return; const g = this.g, h = g.hero;
    // 自己的角色狀態
    const sk = h.state === 'skill' && h.skill ? (h.skill.ring ? 4 : h.skill.dash ? 1 : h.skill.multiHit ? 2 : 3) : 0;
    const fl = (h.divine ? 1 : 0) | (h.blocking ? 2 : 0) | (h.grounded === false ? 4 : 0) | (h.gliding ? 8 : 0);
    n.set({ soul: g.soul.id, h: g.mode === 'story' && h.alive !== undefined ? [r2(h.pos.x), r2(h.pos.y), r2(h.pos.z), r2(h.yaw), Math.max(0, STATES.indexOf(h.state)), r1(h.speedNow || 0), h.comboIdx, h.actionId, sk, fl, Math.max(0, Math.round(h.hp)), Math.round(h.hpMax)] : null });
    // 房主：世界狀態
    if (this.isHost && this.inRun) { this.scaleEnemies(); this.uiT -= dt; if (this.uiT <= 0) { this.uiT = 1 / 12; n.set({ w: this.snapshot(), ui: this.uiState() }); } if (this.orbQ.length) { n.emit('orb', this.orbQ.splice(0, 24)); } }
    n.update(dt, 15);
    // 跟隨房主進關／換關
    const host = this.follow();
    // 其他玩家的分身
    const seen = new Set();
    for (const p of this.players4()) {
      if (p.isMe) continue; seen.add(p.peer);
      let r = this.remotes.get(p.peer); if (!r) { r = new RemotePlayer(this, p.peer); this.remotes.set(p.peer, r); }
      const hh = this.inRun ? p.p.h : null; if (p.p.soul) r.setSoul(p.p.soul, hh && hh[9] & 1);
      r.apply(hh); r.update(dt);
    }
    for (const [k, r] of this.remotes) if (!seen.has(k)) { r.dispose(); this.remotes.delete(k); }
    // 一般玩家：套用房主的世界狀態
    if (this.isGuest && this.inRun && host) this.applyHost(host.p, dt);
  }
  // 跟隨房主進關／換關（房主的 run 編號變了就進房主的那一關）
  follow() {
    const host = this.hostPeer(); if (!this.net) return host;
    if (host && !host.isMe && host.p.run && host.p.run.n !== this.myRun && this.amPlayer) { this.myRun = host.p.run.n; this.g.startCoopStage(host.p.run.st, false); }
    return host;
  }
  // 一般玩家在過關畫面按「下一關」：房主已經開了就直接跟進，否則請房主開下一關
  requestNext() {
    const host = this.hostPeer(); if (!host || host.isMe) return;
    if (host.p.run && host.p.run.n !== this.myRun) { this.follow(); return; }
    this.net.emit('next', 1, host.peer); this.g.banner('已請房主開始下一關', 1.6);
  }
  onNextRequest() {
    const g = this.g, S = g.story; if (!this.isHost || !S || S.phase !== 'clear') return;
    g.nextStage();
  }
  // 連線人數越多，妖怪越耐打：房主端每隻新出現的妖怪（含 Boss）體力 ×（1＋coopHpAdd×(人數−1)）
  scaleEnemies() {
    const n = Math.max(1, Math.min(MAX_PLAYERS, this.players4().length)), m = 1 + (FS_RULES.coopHpAdd || 0) * (n - 1);
    for (const e of this.g.enemies) { if (e._coopMul || e.netPuppet || !e.alive) continue; e._coopMul = m; if (m !== 1) { e.hpMax = Math.round(e.hpMax * m); e.hp = Math.round(e.hp * m); } }
  }
  // ---- 房主端 ----
  players() { const L = [this.g.hero]; if (this.inRun && this.isHost) for (const r of this.remotes.values()) if (r.alive) L.push(r); return L; }
  targetOf(e) {
    let best = this.g.hero, bd = this.g.hero.alive ? Math.hypot(this.g.hero.pos.x - e.pos.x, this.g.hero.pos.z - e.pos.z) : 1e9;
    for (const r of this.remotes.values()) { if (!r.alive) continue; const d = Math.hypot(r.pos.x - e.pos.x, r.pos.z - e.pos.z); if (d < bd - 1.5) { bd = d; best = r; } }
    return best;
  }
  snapshot() {
    const g = this.g, E = [], B = []; const P = this.players();
    const near = (e) => Math.min(...P.map((p) => Math.hypot(p.pos.x - e.pos.x, p.pos.z - e.pos.z)));
    const list = g.enemies.filter((e) => e.alive || (e.deadT !== undefined && e.deadT < 0.5));
    for (const e of list) if (!e.nid) e.nid = ++this.nid;
    for (const e of list) {
      if (e.isBoss) { B.push([e.nid, e.kind, r1(e.pos.x), r1(e.pos.z), r2(e.yaw), e.state, Math.round(e.hp), e.hpMax, e.phase, e.moveId || '', r2(e.t), e.state === 'windup' && e.moveId === 'spouts' ? (e.spoutPts || []).flatMap((s) => [r1(s.x), r1(s.z)]) : 0, e.shielded ? 1 : 0, e.T.name]); continue; }
      E.push([e.nid, e.type, r1(e.pos.x), r1(e.pos.z), r2(e.yaw), e.state, Math.round(e.hp / e.hpMax * 100), e.alive ? 1 : 0]);
    }
    E.sort((a, b) => near({ pos: { x: a[2], z: a[3] } }) - near({ pos: { x: b[2], z: b[3] } }));
    return { e: E.slice(0, 40), b: B };
  }
  uiState() {
    const d = $('dlg'), bs = $('boss').style.display === 'block', b = $('banner'), S = this.g.story;
    if (b.classList.contains('show') && b.textContent !== this._lastBan) { this._lastBan = b.textContent; this.bannerSeq++; } else if (!b.classList.contains('show')) this._lastBan = '';
    return {
      o: $('obj').style.display === 'block' ? $('obj').textContent : '', d: d.classList.contains('show') ? [$('dlgName').textContent, $('dlgText').textContent, d.className.includes(' l') ? 'l' : 'r'] : 0,
      b: bs ? [$('bossName').textContent, parseFloat($('bossFill').style.width) || 0, $('bossPhase').textContent] : 0, bn: [this.bannerSeq, this._lastBan || ''],
      sp: [r1(this.g.hero.spawn.x), r1(this.g.hero.spawn.z)],
      bar: S && S.barriers ? S.barriers.filter((x) => x && x.on).map((x) => x.z) : [], clr: S && S.phase === 'clear' ? S.key : 0,
    };
  }
  onRemoteHit(d, peer) {
    if (!this.isHost) return; const g = this.g, e = g.enemies.find((x) => x.nid === d.id); if (!e || !e.alive) return;
    const dir = new THREE.Vector3(d.dx || 0, 0, d.dz || 1); const wasAlive = e.alive;
    e.takeHit(d.dmg, !!d.c, dir, d.k || 0, d.s || 0, !!d.hv, g);
    if (wasAlive && !e.alive && g.onEnemyKilled) { /* 擊殺計數由 takeHit 內處理 */ }
    void peer;
  }
  queueOrb(b, col) { if (this.isHost && this.inRun) this.orbQ.push([r1(b.pos.x), r1(b.pos.z), r2(b.vel.x), r2(b.vel.z), r2(b.radius), r1(b.life), col || 0]); }
  onBossStrike(boss) { if (this.isHost && this.inRun && boss.nid) this.net.emit('bfx', { id: boss.nid, mv: boss.moveId, sp: (boss.spoutPts || []).map((s) => [r1(s.x), r1(s.z)]) }); }
  // ---- 一般玩家端 ----
  sendHit(e, dmg, crit, dir, knock, stun, heavy) {
    if (!this.net || !e.nid) return;
    this.net.emit('hit', { id: e.nid, dmg: Math.round(dmg), c: crit ? 1 : 0, dx: r2(dir ? dir.x : 0), dz: r2(dir ? dir.z : 1), k: r1(knock || 0), s: r1(stun || 0), hv: heavy ? 1 : 0 }, this.hostPeer() && this.hostPeer().peer);
  }
  onOrbs(list) {
    if (!this.isGuest || !this.inRun) return; const C = this.g.combat;
    for (const [x, z, vx, vz, r, l, col] of list) { const sp = Math.hypot(vx, vz) || 1; C.enemyOrbDir({ pos: new THREE.Vector3(x, 0, z), T: {} }, new THREE.Vector3(vx, 0, vz), { speed: sp, radius: r, life: l }, 0, col || 0xff6a4a); }
  }
  onBossFx(d) {
    if (!this.isGuest || !this.inRun) return; const b = this.puppets.get(d.id); if (!b || !b.isBoss || !b.alive) return;
    b.moveId = d.mv; b.move = b.T.moves[d.mv] || b.move; b.spoutPts = (d.sp || []).map(([x, z]) => ({ x, z })); if (b.move) b.strike(this.g);
  }
  clearPuppets() { for (const p of this.puppets.values()) { try { p.dispose(); } catch (e) { /* ignore */ } } this.puppets.clear(); }
  applyHost(p, dt) {
    const g = this.g, W = p.w, U = p.ui; if (!W) return;
    const seen = new Set();
    for (const [id, type, x, z, yaw, st, hpp, alive] of W.e || []) {
      seen.add(id); let e = this.puppets.get(id);
      if (!e) { e = new Demon(g.scene, type, x, z); e.netPuppet = true; e.nid = id; e.yaw = yaw; this.puppets.set(id, e); g.enemies.push(e); if (g.safeMode) g.toBasic(e.v.g); }
      e.net = { x, z, yaw, st }; e.hp = Math.max(1, e.hpMax * hpp / 100); if (!alive && e.alive) { e.alive = false; e.setState('dead'); }
    }
    for (const B of W.b || []) {
      const [id, kind, x, z, yaw, st, hp, hpMax, ph, mv, t, sp, sh, name] = B; seen.add(id); let e = this.puppets.get(id);
      if (!e && !this._bossLoading?.[id]) { (this._bossLoading = this._bossLoading || {})[id] = true; const T = FS_BOSS[kind], mid = T && (T.model || (kind === 'daji' ? 'daji_d' : null)); (mid ? loadModel(mid).catch(() => null) : Promise.resolve(null)).then((asset) => { if (!this.net) return; const b = new Boss(g.scene, x, z, asset, { kind, name }); b.netPuppet = true; b.nid = id; b.state = 'chase'; this.puppets.set(id, b); g.enemies.push(b); if (g.safeMode) g.toBasic(b.g); }); }
      if (!e) continue;
      e.net = { x, z, yaw }; e.hp = hp; e.hpMax = hpMax; e.phase = ph; e.shielded = !!sh;
      if (st === 'windup' && (e.state !== 'windup' || e.moveId !== mv)) { e.moveId = mv; e.move = e.T.moves[mv]; e.spoutPts = sp ? Array.from({ length: sp.length / 2 }, (_, i) => ({ x: sp[i * 2], z: sp[i * 2 + 1] })) : []; e.setState('windup'); e.t = t; if (e.move) e.play('attack', { loop: false, ts: 0.75 / (e.move.windup + 0.15), key: mv + Math.random(), fade: 0.1 }); }
      else if (st !== 'windup' && e.state !== st) { e.setState(st); if (st === 'dead') e.alive = false; }
    }
    for (const [id, e] of this.puppets) if (!seen.has(id) && e.alive) { e.alive = false; e.setState('dead'); g.fx.vfx.death(e.pos, 0xffffff); }
    // 畫面提示
    if (U) {
      const S = g.story; if (S instanceof FollowStory) S.syncBarriers(U.bar);
      const o = $('obj'); o.textContent = U.o || ''; o.style.display = U.o ? 'block' : 'none';
      const d = $('dlg'); if (U.d) { $('dlgName').textContent = U.d[0]; $('dlgText').textContent = U.d[1]; d.className = 'ui show ' + U.d[2]; } else d.className = 'ui';
      if (U.b) { $('boss').style.display = 'block'; $('bossName').textContent = U.b[0]; $('bossFill').style.width = U.b[1] + '%'; $('bossPhase').textContent = U.b[2]; } else $('boss').style.display = 'none';
      if (U.bn && U.bn[0] !== this._banSeen) { this._banSeen = U.bn[0]; if (U.bn[1]) g.banner(U.bn[1], 1.6); }
      if (U.sp) g.hero.spawn.set(U.sp[0], 0, U.sp[1]);
      if (U.clr && !this._cleared) { this._cleared = true; if (S) { S.phase = 'clear'; S.key = U.clr; } g.coopCleared(U.clr); }
      if (!U.clr) this._cleared = false;
    }
    void dt;
  }
  // 開始一關：一般玩家用 FollowStory
  makeStory(stage, StoryCls, cfg) { this.clearPuppets(); this._bossLoading = {}; this._cleared = false; return this.isHost ? new StoryCls(this.g) : new FollowStory(this.g, cfg, stage); }
}
