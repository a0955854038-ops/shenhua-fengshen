// 關卡 Boss（共用）：第一關 神化妲己（GLB daji_d）、第二關 東海三太子敖丙（程序化長龍）、第三關 雷獸夔、第四關 九頭雉雞精、第五關 中頭目玉石琵琶精與最終 Boss 九尾妖狐（三階段，T.phase3）。
// 數值與招式在 config.js FS_BOSS[kind]（GM 編輯器可改）。招式種類：
//   claw  前方扇形（爪擊／龍息／牛角衝頂）    orbs  扇形彈幕（狐火／水彈／雷球）
//   storm 周身圓形範圍（前搖預警圈）            blink 瞬移到主角身後
//   charge 直線衝鋒（地面長條預警）             spouts 在主角腳下延遲爆發（水柱／落雷，多個預警圈）
// 霸體：只有累積傷害達破防值才踉蹌；體力 phase2.at 以下進入第二階段（加速、召喚）。介面與 Demon 相同，放進 game.enemies 即可。
import * as THREE from 'three';
import { FS_BOSS, FS_FX, FS_ANIM, hex } from '../config.js';
import { GlbView, loadModel } from './CharacterModels.js';
import { updateFrozen } from './Freeze.js';
import { DragonView, KuiView, PheasantView, PipaView, JiuweiView } from './BossModels.js';
import { KongxuanView, WenzhongView, SisterView, SwordView, TongtianView } from './BossModels2.js';
const PROC = { aobing: DragonView, kui: KuiView, pheasant: PheasantView, pipa: PipaView, jiuwei: JiuweiView, kongxuan: KongxuanView, wenzhong: WenzhongView, sister: SisterView, sword: SwordView, tongtian: TongtianView };
const RAINBOW = [0xff4a4a, 0xffd34a, 0x4aff7a, 0x4aa0ff, 0xc86aff];

const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const warnMat = () => new THREE.MeshBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });

export class Boss {
  constructor(scene, x, z, asset, { name, kind = 'daji' } = {}) {
    this.kind = kind; this.type = 'boss'; this.isBoss = true; this.scene = scene; this.T = { ...FS_BOSS[kind] }; if (name) this.T.name = name;
    this.home = new THREE.Vector3(x, 0, z); this.pos = this.home.clone(); this.radius = this.T.radius; this.yaw = 0;
    this.hp = this.hpMax = this.T.hp; this.alive = true; this.state = 'idle'; this.t = 0; this.cd = 1.2; this.blinkCd = 6; this.poise = 0; this.phase = 1; this.deadT = 0; this.markT = 0;
    this.g = new THREE.Group(); scene.add(this.g);
    const H = this.T.height;
    const VC = asset ? null : PROC[this.T.view || kind]; this.view = VC ? new VC(H, this.T) : asset ? new GlbView(this.T.model || 'daji_d', asset, { height: H }) : null; // 有 GLB（神化妲己、神化敖丙）就用模型，否則程序化
    if (this.view) this.g.add(this.view.root); else this.g.add(this.cone = new THREE.Mesh(new THREE.ConeGeometry(1, H, 8).translate(0, H / 2, 0), new THREE.MeshLambertMaterial({ color: 0xc0405a })));
    this._want = asset ? this.T.model || 'daji_d' : null; // 第 6～10 關：有 GLB 模型的 Boss 先用程序化模型，下載完自動換成正式模型（第二階段換真身）
    if (!asset) this.wantModel();
    const warn = (geo) => { const m = new THREE.Mesh(geo, warnMat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.08; scene.add(m); return m; };
    this.ringCircle = warn(new THREE.RingGeometry(0.15, 1, 48)); this.ringFan = warn(new THREE.CircleGeometry(1, 32, Math.PI / 2 - 1.13, 2.27));
    this.ringLine = warn(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)); // 衝鋒：沿前方的長條
    this.spoutRings = [];
    this.aura = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.6, 48), new THREE.MeshBasicMaterial({ color: this.mainColor(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.aura.rotation.x = -Math.PI / 2; this.aura.position.y = 0.06; this.aura.scale.setScalar(this.T.radius / 1.1); this.g.add(this.aura);
    this.sync(0);
  }
  wantModel() {
    const PM = this.T.phaseModels || {}; let id = this.T.model || null; for (let p = 2; p <= this.phase; p++) if (PM[p]) id = PM[p];
    if (!id || id === this._want) return; this._want = id;
    loadModel(id).then((a) => { if (this._want !== id || !this.g.parent) return; this.setView(new GlbView(id, a, { height: this.T.height }), id); }).catch(() => { /* 下載失敗：保留程序化模型 */ });
  }
  setView(v, id) {
    const first = !!this.view && !this.view.asset; if (this.view) this.g.remove(this.view.root); if (this.cone) { this.g.remove(this.cone); this.cone = null; }
    this.view = v; this.g.add(v.root); this.modelId = id; this.play(this.alive ? 'idle' : 'death', this.alive ? undefined : { loop: false });
    if (this.phase >= 2 && this.T.phaseModels && this.T.phaseModels[this.phase] === id && this.fxPillar) this.fxPillar(); // 換成真身時的光柱
  }
  // 招式動作：模型有 mv_<招式> 對應就用專屬動作，否則用一般攻擊
  mvAct(id) { const m = this.view && this.view.asset && FS_ANIM[this.modelId]; return m && m['mv_' + id] ? 'mv_' + id : 'attack'; }
  static async create(scene, x, z, opts = {}) { let a = null; const kind = opts.kind || 'daji'; if (kind === 'daji') { try { a = await loadModel(FS_BOSS.daji.model || 'daji_d'); } catch (e) { /* 占位 */ } } return new Boss(scene, x, z, a, opts); }
  get name() { return this.T.name; }
  get speedMul() { return (this.phase >= 2 ? this.PT.speedMul : 1) * (this.slowT > 0 ? Math.max(0.75, this.slowMul || 0.75) : 1); } // Boss 抗緩速（最多慢 25%）
  get PT() { return this.phase === 3 && this.T.phase3 ? this.T.phase3 : this.T.phase2; } // 目前階段設定（第三階段：九尾妖狐）
  mainColor() { return this.kind === 'daji' ? hex(FS_FX.boss.main) : hex(this.T.color || '#ffffff'); }
  warnColor() { return this.kind === 'daji' ? hex(FS_FX.boss.warn) : hex(this.T.warn || '#ff3a3a'); }
  setState(s) { this.state = s; this.t = 0; }
  play(act, o) { if (!this.view) return; const rc = this.view.asset && (this.view.asset.clips.Roar ? 'Roar' : this.view.asset.clips.Screech ? 'Screech' : this.view.asset.clips.Howl ? 'Howl' : null); /* 怒吼：Roar／Screech／Howl（九尾妖狐） */ if (this.roarT > 0 && rc && act !== 'death') { this.view.play(rc, { loop: false, key: 'roar' + this.roarN }); return; } this.view.playAct(act, o); }
  // 模型有 Roar 動作時（夔）：登場與換階段時仰天咆哮
  roar(sec = 1.6) { this.roarT = sec; this.roarN = (this.roarN || 0) + 1; }

  takeHit(dmg, crit, dir, knock, stun, heavy, g) {
    if (!this.alive || this.state === 'intro') return;
    if (this.netPuppet) { g.onEnemyDamaged && g.onEnemyDamaged(this, Math.min(dmg, this.hp)); this.flash = 0.1; g.fx.number(this.pos, (crit ? '暴擊 ' : '') + dmg, crit ? 'crit' : ''); g.fx.sound(crit ? 'crit' : 'hit'); g.coop.sendHit(this, dmg, crit, dir, knock, stun, heavy); return; } // 連線：通知房主扣血
    if (this.armor > 0) dmg = Math.max(1, Math.round(dmg * (1 - this.armor))); // 陣眼護體（第七關）
    if (this.shielded) { const f = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; if (dir.x * f.x + dir.z * f.z < 0.3) { dmg = Math.max(1, Math.round(dmg * (1 - this.T.shield.reduce))); if (!this._shTxt || g.time - this._shTxt > 0.8) { this._shTxt = g.time; g.fx.number(this.pos, '神光護體！繞到背後', 'skillname'); } } } // 五色神光：正面大幅減傷
    g.onEnemyDamaged && g.onEnemyDamaged(this, Math.min(dmg, this.hp)); // 神魂累積
    this.hp -= dmg; this.flash = 0.1;
    g.fx.number(this.pos, (crit ? '暴擊 ' : '') + dmg, crit ? 'crit' : ''); g.fx.spark({ x: this.pos.x, y: 0.8, z: this.pos.z }, crit ? 0xffd34a : 0xffe0e8, crit ? 10 : 6); g.fx.sound(crit ? 'crit' : 'hit');
    if (this.hp <= 0) { this.hp = 0; this.alive = false; this.setState('dead'); this.hideWarn(); this.play('death', { loop: false, fade: 0.2 }); g.onEnemyKilled(this); g.fx.sound('die'); return; }
    if (this.phase === 1 && this.hp <= this.hpMax * this.T.phase2.at) { this.phase = 2; this.roar(); g.onBossPhase && g.onBossPhase(this); }
    if (this.phase === 2 && this.T.phase3 && this.hp <= this.hpMax * this.T.phase3.at) { this.phase = 3; this.roar(); g.onBossPhase && g.onBossPhase(this); }
    this.poise += dmg * (heavy ? 1.3 : 1);
    if (this.poise >= this.hpMax * this.T.poise && this.state !== 'stagger') {
      this.poise = 0; this.hideWarn(); this.setState('stagger'); this.knockV = new THREE.Vector3(dir.x, 0, dir.z).multiplyScalar(4);
      this.play('hurt', { loop: false, ts: 0.45, key: 'stg' + (this.nStg = (this.nStg || 0) + 1) }); g.fx.number(this.pos, '破防！', 'skillname'); g.shake && g.shake(0.25);
    }
  }
  // 強制進入第二階段（三霄：姊妹倒下時暴怒）
  enrage(g) { if (this.alive && this.phase === 1) { this.phase = 2; g.onBossPhase && g.onBossPhase(this); } }
  cnt(M) { return this.phase === 3 ? (M.count3 || M.count2 || M.count) : this.phase === 2 ? (M.count2 || M.count) : M.count; }
  hideWarn() { for (const r of [this.ringCircle, this.ringFan, this.ringLine, ...this.spoutRings]) r.material.opacity = 0; }
  // 依距離挑招：T.ai = { near: [[招, 權重]…], mid: […], far: […] }（近 <4.5、中 <9、遠）
  choose(d) {
    if (d > 10 && this.T.moves.blink && this.blinkCd <= 0 && Math.random() < 0.45) return 'blink';
    const band = d < 4.5 ? 'near' : d < 9 ? 'mid' : 'far', list = (this.T.ai && this.T.ai[band]) || [['claw', 1]];
    const P2 = this.phase >= 2, tot = list.reduce((a, [m, w]) => a + w * (P2 && (m === 'storm' || m === 'spouts') ? 1.5 : 1), 0); let r = Math.random() * tot;
    for (const [m, w] of list) { r -= w * (P2 && (m === 'storm' || m === 'spouts') ? 1.5 : 1); if (r <= 0) return m; }
    return list[0][0];
  }
  update(dt, g) {
    const T = this.T, h = g.targetOf ? g.targetOf(this) : g.hero; this.t += dt; this.cd -= dt * this.speedMul; this.blinkCd -= dt; this.markT = Math.max(0, this.markT - dt); this.flash = Math.max(0, (this.flash || 0) - dt);
    if (this.state === 'dead') { this.deadT += dt; if (this.deadT > 2.2) { const k = Math.max(0, 1 - (this.deadT - 2.2) / 1.2); this.g.scale.setScalar(Math.max(0.001, k)); this.aura.material.opacity = 0.4 * k; if (k <= 0) this.g.visible = false; } this.sync(dt); return; }
    this.wantModel(); this.updateSwords(dt); // 第二階段換真身／飛劍
    if (this.roarT > 0) this.roarT -= dt; if (this.slowT > 0) this.slowT -= dt;
    if (this.state === 'intro') { this.play('idle'); this.sync(dt); return; }
    if (this.netPuppet) { // 連線一般玩家：位置跟著房主，預警圈照畫，不自己出招
      const n = this.net; if (n) { const k = Math.min(1, dt * 10); this.pos.x += (n.x - this.pos.x) * k; this.pos.z += (n.z - this.pos.z) * k; this.yaw += angDiff(n.yaw, this.yaw) * k; }
      if (this.state !== 'windup') { this.hideWarn(); this.play(this.state === 'dash' ? 'run' : this.state === 'chase' && n && Math.hypot(n.x - this.pos.x, n.z - this.pos.z) > 0.15 ? 'walk' : 'idle'); this.sync(dt); return; }
    }
    if (updateFrozen(this, dt, this.g)) { this.hideWarn && this.hideWarn(); this.g.position.copy(this.pos); return; } // 結凍：Boss 時間較短
    if (T.shield) { this.shT = (this.shT ?? T.shield.every) - dt; if (!this.shielded && this.shT <= 0) { this.shielded = true; this.shT = T.shield.dur; g.fx.sound('transform'); g.fx.pfx.play('sunburst', this.pos, { size: 0.8, speed: 1.4 }); } else if (this.shielded && this.shT <= 0) { this.shielded = false; this.shT = T.shield.every * (this.phase >= 2 ? 0.75 : 1); } }
    const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z, d = Math.hypot(dx, dz), toHero = Math.atan2(dx, dz);
    const face = (a, k = 6) => { this.yaw += angDiff(a, this.yaw) * Math.min(1, dt * k); };
    const W = this.phase >= 2 ? this.PT.windupMul : 1;
    switch (this.state) {
      case 'idle': case 'chase': {
        if (!h.alive) { this.play('idle'); face(toHero, 2); break; }
        if (this.cd <= 0) { const m = this.choose(d); if (m !== 'chase') { this.startMove(m, g); break; } this.cd = 0.6; }
        const stop = T.keep || 3.2;
        const far = T.anchor && Math.hypot(this.pos.x + dx / d - this.home.x, this.pos.z + dz / d - this.home.z) > T.anchor; // 誅仙四劍：不離開自己的門
        if (d > stop && !far) { const sp = T.speed * this.speedMul; this.pos.x += dx / d * sp * dt; this.pos.z += dz / d * sp * dt; face(toHero, 8); this.play(sp > 4 ? 'run' : 'walk', { ts: sp / 3.6 }); }
        else { face(toHero, 8); this.play('idle'); }
        break; }
      case 'windup': {
        const M = this.move, k = Math.min(1, this.t / (M.windup * W)), id = this.moveId, op = 0.2 + k * 0.5, wc = this.warnColor();
        if (this.t < M.windup * W * 0.7 && id !== 'spouts' && !this.netPuppet) face(toHero, 8);
        if (id === 'storm') { const r = this.ringCircle; r.material.color.setHex(wc); r.material.opacity = op; r.scale.setScalar(M.radius * (0.3 + 0.7 * k)); r.position.set(this.pos.x, 0.08, this.pos.z); }
        if (id === 'claw') { const r = this.ringFan; r.material.color.setHex(wc); r.material.opacity = op * 0.9; r.scale.setScalar(M.range + 0.6); r.position.set(this.pos.x, 0.08, this.pos.z); r.rotation.z = this.yaw + Math.PI; }
        if (id === 'charge') { const r = this.ringLine; r.material.color.setHex(wc); r.material.opacity = op; r.scale.set(M.width, M.dist, 1); r.position.set(this.pos.x, 0.08, this.pos.z); r.rotation.z = this.yaw + Math.PI; }
        if (id === 'spouts') this.spoutRings.forEach((r, i) => { const s = this.spoutPts[i]; if (!s) { r.material.opacity = 0; return; } r.material.color.setHex(wc); r.material.opacity = op; r.scale.setScalar(M.radius * (0.4 + 0.6 * k)); r.position.set(s.x, 0.09, s.z); });
        if (this.netPuppet) { this.sync(dt); return; }
        if (this.t >= M.windup * W) this.strike(g);
        break; }
      case 'dash': { // 衝鋒中
        const M = this.move, step = M.dist / M.time * dt; this.pos.x += Math.sin(this.yaw) * step; this.pos.z += Math.cos(this.yaw) * step;
        for (const q of (g.players ? g.players() : [h])) if (!(this.dashHit || (this.dashHit = new Set())).has?.(q) && q.alive && Math.hypot(q.pos.x - this.pos.x, q.pos.z - this.pos.z) < M.width * 0.5 + q.radius + this.radius * 0.6 && q.pos.y < 1.6) { this.dashHit.add(q); q.receiveHit(T.atk * M.mul, this.pos, g); }
        if (this.t >= M.time) { this.setState('recover'); this.play('idle'); }
        break; }
      case 'recover': if (this.t >= this.move.recover * W) this.setState('chase'); break;
      case 'stagger': this.pos.addScaledVector(this.knockV, dt); this.knockV.multiplyScalar(Math.max(0, 1 - dt * 6)); if (this.t >= T.stagger) { this.setState('chase'); this.cd = 0.4; } break;
      case 'blink': {
        const k = this.t / 0.35; this.g.visible = Math.floor(this.t * 30) % 2 === 0 || k > 1;
        if (k >= 1 && !this.blinked) { this.blinked = true; const by = h.yaw + Math.PI; this.pos.set(h.pos.x + Math.sin(by) * 2.6, 0, h.pos.z + Math.cos(by) * 2.6); g.world.resolve(this.pos, this.radius); this.yaw = Math.atan2(h.pos.x - this.pos.x, h.pos.z - this.pos.z); g.fx.spark({ x: this.pos.x, y: 0.5, z: this.pos.z }, this.mainColor(), 12); }
        if (this.t >= 0.5) { this.g.visible = true; this.startMove('claw', g); }
        break; }
    }
    if (h.alive && this.state !== 'dash') { const r = this.radius + h.radius; if (d < r && d > 1e-4) { this.pos.x -= dx / d * (r - d); this.pos.z -= dz / d * (r - d); } }
    g.world.resolve(this.pos, this.radius);
    this.sync(dt);
  }
  startMove(id, g) {
    this.moveId = id;
    if (id === 'blink') { this.blinkCd = this.T.moves.blink.cd; this.blinked = false; this.setState('blink'); this.play('dash', { key: 'blink' + Math.random() }); g.fx.sound('dodge'); return; }
    const M = this.move = this.T.moves[id]; if (!M) { this.cd = 0.5; return; }
    this.setState('windup');
    const W = this.phase >= 2 ? this.PT.windupMul : 1;
    this.play(this.mvAct(id), { loop: false, ts: 0.75 / (M.windup * W + 0.15), key: id + Math.random(), fade: 0.1 });
    if (id === 'spouts') { // 預警圈：主角腳下＋周圍
      const n = this.cnt(M), h = g.targetOf ? g.targetOf(this) : g.hero; this.spoutPts = [];
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 2.5 + Math.random() * 4; this.spoutPts.push({ x: h.pos.x + Math.cos(a) * r, z: h.pos.z + Math.sin(a) * r }); }
      while (this.spoutRings.length < n) { const m = new THREE.Mesh(new THREE.RingGeometry(0.1, 1, 36), warnMat()); m.rotation.x = -Math.PI / 2; this.scene.add(m); this.spoutRings.push(m); }
    }
    if (id === 'orbs') g.fx.sound('orb');
  }
  strike(g) {
    const M = this.move, atk = this.T.atk * M.mul, id = this.moveId, col = this.mainColor(); this.hideWarn(); this.setState('recover'); this.cd = M.cd || 1.4;
    const P = this.netPuppet ? [] : g.players ? g.players() : [g.hero]; if (g.coop) g.coop.onBossStrike(this); // 連線：招式特效同步給其他玩家；範圍內所有玩家都會被打
    this.play(this.mvAct(id), { loop: false, ts: 1.4, key: 'strike' + Math.random(), at: 0.45, fade: 0.05 });
    if (id === 'orbs') {
      if (this.netPuppet) { g.fx.sound('orb'); return; } // 連線：彈幕由房主送來
      const n = this.cnt(M), sp = M.spread * Math.PI / 180;
      for (let i = 0; i < n; i++) { const a = this.yaw + (n > 1 ? -sp / 2 + sp * i / (M.spread >= 300 ? n : n - 1) : 0); g.combat.enemyOrbDir(this, new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), M.orb, atk, M.rainbow ? RAINBOW[i % 5] : col); }
      g.fx.sound('orb'); return;
    }
    if (id === 'storm') {
      g.fx.shock(this.pos, M.radius, col); g.fx.slash(this.pos, this.yaw, M.radius, 360, col, 1, 0.3); g.shake(0.4); g.fx.sound('transform');
      g.fx.pfx.play({ aobing: 'splash', kui: 'thunderclap', pheasant: 'fireRing', pipa: 'spinSlash', jiuwei: 'foxCircle', kongxuan: 'sunburst', wenzhong: 'thunderclap', bixiao: 'spinSlash', xianxian: 'spinSlash', duobao: 'holyPillar', tongtian: 'sunburst' }[this.kind] || 'slam', this.pos, { size: M.radius / 4, speed: 1.4 });
      for (const h of P) if (h.alive && Math.hypot(h.pos.x - this.pos.x, h.pos.z - this.pos.z) < M.radius + h.radius && h.pos.y < 1.5) h.receiveHit(atk, this.pos, g);
      return;
    }
    if (id === 'charge') { this.dashHit = new Set(); this.setState('dash'); this.play('run', { ts: 2.5, key: 'chg' + Math.random() }); g.fx.sound('dodge'); g.shake(0.2); return; }
    if (id === 'spouts') {
      for (const s of this.spoutPts) { if (this.kind === 'kui') { g.fx.vfx.strike(s, col); g.fx.pfx.play('thunderStrike', s, { speed: 1.6, size: 0.8 }); } else if (this.kind === 'aobing') { g.fx.vfx.water(s, M.radius); g.fx.pfx.play('geyser', s, { speed: 1.5, size: 0.9 }); } else if (this.kind === 'pheasant') g.fx.pfx.play('flamePillar', s, { speed: 1.6, size: 0.8 }); else if (this.kind === 'jiuwei') g.fx.pfx.play('foxFlame', s, { speed: 1.4, size: 1.1 }); else if (this.kind === 'pipa') g.fx.pfx.play('zap', s, { speed: 1.4, size: 1 }); else if (this.kind === 'wenzhong') { g.fx.vfx.strike(s, col); g.fx.pfx.play('thunderStrike', s, { speed: 1.6, size: 0.8 }); } else if (this.kind !== 'daji') g.fx.pfx.play(this.kind === 'yunxiao' ? 'geyser' : this.kind === 'luxian' ? 'smite' : 'holyPillar', s, { speed: 1.5, size: 0.9 }); }
      for (const s of this.spoutPts) { if (this.kind === 'daji') g.fx.pillar({ x: s.x, z: s.z }, col); g.fx.shock({ x: s.x, y: 0, z: s.z }, M.radius, col); for (const h of P) if (!h._sp && h.alive && Math.hypot(h.pos.x - s.x, h.pos.z - s.z) < M.radius + h.radius) { h._sp = 1; h.receiveHit(atk, { x: s.x, y: 0, z: s.z }, g); } } for (const h of P) h._sp = 0;
      g.shake(0.35); g.fx.sound('transform'); return;
    }
    // claw：前方扇形
    g.fx.slash(this.pos, this.yaw, M.range + 0.5, M.arcDeg, col, 1.4); if (M.range > 6) g.fx.cone(this.pos, this.yaw, M.range, M.arcDeg, col); g.fx.sound('swing');
    for (const h of P) { const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z;
      if (h.alive && Math.hypot(dx, dz) <= M.range + h.radius && Math.abs(angDiff(Math.atan2(dx, dz), this.yaw)) < M.arcDeg * Math.PI / 360 && h.pos.y < 1.5) h.receiveHit(atk, this.pos, g); }
  }
  // 通天教主第二階段（紫黑劍龍）：身後懸浮四把飛劍
  updateSwords(dt) {
    const on = this.T.phaseSwords && this.phase >= this.T.phaseSwords && this.alive;
    if (!on) { if (this.swords) this.swords.visible = false; return; }
    if (!this.swords) {
      const g = this.swords = new THREE.Group(), H = this.T.height, blade = new THREE.BoxGeometry(0.12, 1, 0.03).translate(0, 0.5, 0), hilt = new THREE.BoxGeometry(0.32, 0.06, 0.08);
      const cols = [0xb06aff, 0x6a3aff, 0xff4a8a, 0x3a1a6a];
      for (let i = 0; i < 4; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x1a1028, emissive: cols[i], emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.3 }); const s = new THREE.Group(); const b = new THREE.Mesh(blade, m); b.scale.set(H * 0.12, H * 0.5, H * 0.12); const h = new THREE.Mesh(hilt, m); h.scale.setScalar(H * 0.25); s.add(b, h); s.rotation.x = Math.PI; g.add(s); }
      this.g.add(g);
    }
    const g = this.swords, H = this.T.height, t = performance.now() / 1000; g.visible = true;
    g.children.forEach((s, i) => { const a = (i - 1.5) * 0.55; s.position.set(Math.sin(a) * H * 0.55, H * (0.95 + 0.06 * Math.sin(t * 2 + i)), -H * 0.42 - Math.cos(a) * H * 0.1); s.rotation.z = a * 0.6; s.rotation.y = t * 0.6 + i; });
  }
  sync(dt) {
    this.g.position.set(this.pos.x, 0, this.pos.z); this.g.rotation.y = this.yaw;
    this.aura.rotation.z += dt * (this.phase >= 2 ? 3 : 1.2); this.aura.material.color.setHex(this.shielded ? RAINBOW[Math.floor(performance.now() / 120) % 5] : this.phase >= 2 && this.kind === 'daji' ? hex(FS_FX.boss.phase2) : this.mainColor()); this.aura.scale.setScalar(this.T.radius / 1.1 * (this.shielded ? 1.8 : 1));
    if (this.view) { this.view.rage = this.phase; this.view.shielded = this.shielded; this.view.pivot.position.x = this.flash > 0 ? (Math.random() - 0.5) * 0.1 : 0; this.view.update(dt); }
    this.updateMark();
  }
  updateMark() {
    if (this.markT > 0 && this.alive) {
      if (!this.markMesh) { this.markMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshBasicMaterial({ color: 0xffd36a })); this.markMesh.position.y = this.T.height + 0.6; this.g.add(this.markMesh); }
      this.markMesh.visible = true; this.markMesh.rotation.y += 0.08;
    } else if (this.markMesh) this.markMesh.visible = false;
  }
  dispose() { this.scene.remove(this.g); for (const r of [this.ringCircle, this.ringFan, this.ringLine, ...this.spoutRings]) this.scene.remove(r); }
}
