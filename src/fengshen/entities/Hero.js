// 主角（楊戩）：人形＋神化（機械楊戩），兩種外觀都是自製程序化模型（共用同一套骨架節點與程序動畫）
// 移動／自動奔跑、跳躍、閃避（無敵幀）、格擋、三段普攻、三技能、受擊、死亡重生；神力累積與限時神化（TransformationStateMachine）
// 命中由攻擊窗＋扇形掃掠判定（combat/Combat.js），動畫只是表現。
import * as THREE from 'three';
// 風火輪：兩個平放的火輪（金色輪圈＋外圈火焰），踩在腳下
function buildFireWheels() {
  const g = new THREE.Group(), rings = [], flames = [];
  const gold = new THREE.MeshBasicMaterial({ color: 0xffc04a }), fire = new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), core = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.2, 0.13, 0); g.add(w); rings.push(w);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 20), gold); r.rotation.x = Math.PI / 2; w.add(r);
    for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.03), gold); sp.rotation.y = k * Math.PI / 4; w.add(sp); }
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), core); c.rotation.x = -Math.PI / 2; w.add(c);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), fire); f.position.set(Math.cos(a) * 0.36, 0.1, Math.sin(a) * 0.36); w.add(f); flames.push(f); }
  }
  g.userData = { rings, flames }; g.visible = false; return g;
}
import { FS_PLAYER as P, FS_COMBO, FS_SKILLS, FS_FX, calcDamage, hex } from '../config.js';
import { sweep } from '../combat/Combat.js';
import { TransformationStateMachine } from '../transformation/TransformationStateMachine.js';
import { buildDivineModel, animateDivineExtras } from './DivineModel.js';
import { makeSuperView, superCombo, superSkills } from '../souls/SuperForms.js';

const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
const _v = new THREE.Vector3();
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
export const POWER_GAIN = { hit: 4, crit: 3, hurtMul: 0.25, kill: 6 };

function buildHeroModel() {
  const robe = lam(0xe9e9ef), blue = lam(0x3a64b0), skin = lam(0xf0d2b4), hair = lam(0x1a1a22), gold = lam(0xd9a441, 0x3a2400), steel = lam(0xdfe6ee, 0x202830), shaft = lam(0x6a2a22);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.62, 8), robe); chest.position.y = 0.3; torso.add(chest);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.1, 8), blue); sash.position.y = 0.03; torso.add(sash);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.5, 8), robe); skirt.position.y = -0.2; hips.add(skirt);
  const head = new THREE.Group(); head.position.y = 0.78; torso.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skin));
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hairM.position.y = 0.02; head.add(hairM);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), hair); bun.position.set(0, 0.17, -0.06); head.add(bun);
  const eye3 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: 0xffd36a })); eye3.position.set(0, 0.07, 0.165); head.add(eye3); // 天眼印記
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(0.33 * side, 0.55, 0); torso.add(sh);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 6), robe); up.position.y = -0.31; sh.add(up);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 6), blue); cuff.position.y = -0.58; sh.add(cuff);
    const hand = new THREE.Group(); hand.position.y = -0.66; sh.add(hand);
    hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), skin));
    return { sh, hand };
  };
  const aL = arm(-1), aR = arm(1);
  const leg = (side) => {
    const g = new THREE.Group(); g.position.set(0.13 * side, 0, 0); hips.add(g);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.88, 6), lam(0x2c2f3a)); l.position.y = -0.46; g.add(l);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.26), lam(0x1d1d24)); boot.position.set(0, -0.9, 0.05); g.add(boot);
    return g;
  };
  const lL = leg(-1), lR = leg(1);
  // 三尖兩刃刀：沿手臂方向延伸（手臂向前時刀尖向前）
  const spear = new THREE.Group(); aR.hand.add(spear);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), shaft); sh.position.y = -0.75; spear.add(sh);
  const tipBase = -2.0;
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 4), steel); blade.rotation.x = Math.PI; blade.position.y = tipBase - 0.3; spear.add(blade);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 4), steel); b.rotation.set(Math.PI, 0, s * 0.35); b.position.set(s * 0.11, tipBase - 0.1, 0); spear.add(b); }
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.08), gold); guard.position.y = tipBase + 0.05; spear.add(guard);
  root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { root, body, hips, torso, head, aL, aR, lL, lR, spear };
}


// 程序化外觀：人形與神化共用動畫（神化另有光翼、彩帶、光環）
class ProcView {
  constructor(m, scale = 1) { this.m = m; this.root = m.root; this.walkPhase = 0; this.root.scale.setScalar(scale); }
  animate(h, dt) { const m = this.m, s = h.state === 'transform' ? 'skill' : h.state; const self = this;
    const hh = { ...h, state: s, skill: h.skill || { id: 'wave', castAt: 0.3, hitStart: 0, hitEnd: 1 }, combo: h.comboIdx, grounded: h.grounded };
    this._anim(hh, dt, m);
    if (m.wingL) animateDivineExtras(m, h, dt, performance.now() / 1000); }
  _anim(h, dt, m) {
    const s = h.state;
    let lL = 0, lR = 0, aLx = 0.15, aLz = 0.15, aRx = -0.35, aRz = -0.1, tY = 0, tX = 0, spear = -2.4, bodyY = 0, spin = 0, hipY = 0.95;
    const sp = h.speedNow;
    if (s === 'move' || (s === 'idle' && h.blocking)) {
      this.walkPhase += dt * (sp > 6 ? 11 : 8); const a = Math.min(1, sp / 5) * 0.7;
      lL = Math.sin(this.walkPhase) * a; lR = -lL; aLx = -lL * 0.8; tX = sp > 6 ? 0.2 : 0.05; hipY += Math.abs(Math.cos(this.walkPhase)) * 0.05;
    } else if (s === 'idle') { tX = Math.sin(performance.now() * 0.002) * 0.02; }
    if (h.blocking) { aRx = -1.25; aRz = 0.5; aLx = -1.2; aLz = -0.4; spear = -1.57 + 1.57; tY = 0.3; }
    if (s === 'attack') {
      const A = FS_COMBO[Math.max(0, h.combo)], k = Math.min(1, h.t / A.hitEnd);
      if (h.combo === 0) { tY = 1.1 - k * 2.2; aRx = -1.45; aRz = 0.3; spear = 0; }
      else if (h.combo === 1) { tY = -1.1 + k * 2.2; aRx = -1.45; aRz = -0.2; spear = 0; }
      else { const w = h.t < A.hitStart ? -0.6 : 0; tX = 0.35; tY = w * 0.5; aRx = -1.6 + w; aRz = 0; aLx = -1.2; spear = 0; lL = 0.6; lR = -0.4; }
    } else if (s === 'skill') {
      const S = h.skill;
      if (S.id === 'spin') { spin = Math.min(1, Math.max(0, (h.t - S.hitStart) / (S.hitEnd - S.hitStart))) * Math.PI * 4; aRx = -1.5; aRz = 0.9; spear = 0; }
      else if (S.id === 'thrust') { tX = 0.45; aRx = -1.6; aLx = -1.3; spear = 0; lL = 0.8; lR = -0.6; }
      else { aRx = -2.6 + Math.min(1, h.t / S.castAt) * 1.2; aLx = -1.5; spear = 0; }
    } else if (s === 'dodge') { tX = 0.9; lL = -1.2; lR = -0.9; bodyY = -0.25; aRx = -0.8; }
    else if (s === 'hurt') { tX = -0.35; aLx = -0.6; aRx = -0.2; }
    else if (s === 'dead') { m.root.rotation.x = -Math.min(Math.PI / 2, h.deadT * 4); m.root.position.y = 0.15; }
    if (!h.grounded) { lL = -0.7; lR = 0.3; }
    const L = (o, v) => (o.rotation.x += (v - o.rotation.x) * Math.min(1, dt * 18));
    L(m.lL, lL); L(m.lR, lR); L(m.aL.sh, aLx); L(m.aR.sh, aRx); L(m.torso, tX);
    m.aL.sh.rotation.z += (aLz - m.aL.sh.rotation.z) * Math.min(1, dt * 18); m.aR.sh.rotation.z += (aRz - m.aR.sh.rotation.z) * Math.min(1, dt * 18);
    m.torso.rotation.y += (tY - m.torso.rotation.y) * Math.min(1, dt * (s === 'attack' ? 30 : 14));
    m.spear.rotation.x += (spear - m.spear.rotation.x) * Math.min(1, dt * 16);
    m.hips.position.y = hipY + bodyY; m.body.rotation.y = spin;
  }
}

export class Hero {
  constructor(scene, spawn, soul) {
    this.scene = scene; this.soul = soul;
    this.obj = new THREE.Group(); scene.add(this.obj);
    this.views = { human: new ProcView(buildHeroModel()), divine: new ProcView(buildDivineModel(), soul.transformed.height / 1.85) };
    this.view = this.views.human; this.obj.add(this.view.root);
    this.spawn = spawn.clone(); this.pos = spawn.clone(); this.height = P.height;
    this.humanSkills = soul.humanSkillNames ? FS_SKILLS.map((S, i) => ({ ...S, ...((soul.humanSkillMods || [])[i] || {}), name: soul.humanSkillNames[i] || S.name })) : FS_SKILLS;
    if (soul.fireWheels) { this.wheels = buildFireWheels(); this.obj.add(this.wheels); } // 哪吒：風火輪
    this.skillCd = FS_SKILLS.map(() => 0); this.divineCd = soul.skillTree.map(() => 0); this.soulLevel = 3; this.actionId = 0;
    if (soul.superDef) { this.superComboList = superCombo(soul); this.superSkillList = superSkills(soul); } // 獸神化：全範圍普攻與技能
    this.tf = new TransformationStateMachine(soul, (s, prev) => this.onForm(s, prev));
    this.reset();
  }
  // 換成 GLB 模型外觀（載入完成後由主程式呼叫；失敗則維持程序化模型）
  useModels(human, divine) {
    const cur = this.view === this.views.super ? 'super' : this.view === this.views.divine ? 'divine' : 'human';
    if (human) this.views.human = human; if (divine) this.views.divine = divine;
    this.obj.remove(this.view.root); this.view = this.views[cur]; this.obj.add(this.view.root);
  }
  dispose() { this.scene.remove(this.obj); }
  setView(v) { if (this.view === v) return; this.obj.remove(this.view.root); this.view = v; this.obj.add(v.root); }
  reset() {
    this.pos.copy(this.spawn); this.vy = 0; this.yaw = Math.PI; this.hpBase = P.hp; this.hpMax = P.hp; this.hp = P.hp; this.alive = true;
    this.state = 'idle'; this.t = 0; this.comboIdx = -1; this.buffer = false; this.moveT = 0; this.iframe = 0; this.dodgeCd = 0; this.blocking = false;
    this.hitSet = new Set(); this.skill = null; this.knock = new THREE.Vector3(); this.dodgeDir = new THREE.Vector3(); this.speedNow = 0; this.flashT = 0; this.deadT = 0;
    this.skillCd.fill(0); this.divineCd.fill(0); this.tf.reset(); this.divine = false; this.applyForm();
    this.obj.rotation.set(0, 0, 0); this.obj.visible = !this.hidden;
  }
  // ---- 形態 ----
  get super() { return this.divine && this.tf.super && !!this.superSkillList; } // 獸神化（第三型態）
  get radius() { return this.divine ? this.soul.transformed.radius * (this.super && this.views.super ? this.views.super.radiusMul : 1) : P.radius; }
  get atk() { return P.atk * (this.divine ? this.tf.T.atkMul : 1); }
  get def() { return P.def + (this.divine ? this.tf.T.defAdd : 0); }
  get combo() { return this.super ? this.superComboList : this.divine ? this.soul.combo : FS_COMBO; }
  get skills() { return this.super ? this.superSkillList : this.divine ? this.soul.skillTree : this.humanSkills; }
  get cds() { return this.divine ? this.divineCd : this.skillCd; }
  skillLocked(i) { return this.divine && !this.super && (this.soul.skillTree[i].unlockLevel || 1) > this.soulLevel; }
  applyForm() {
    const ratio = this.hpMax ? this.hp / this.hpMax : 1;   // 保留血量比例（規格書 4）
    this.hpMax = this.hpBase * (this.divine ? this.tf.T.hpMul : 1); this.hp = Math.max(1, ratio * this.hpMax);
    if (this.super && !this.views.super) this.views.super = makeSuperView(this, (FS_FX.souls[this.soul.id] || {}).elemColor || '#ffe6a0');
    this.setView(this.super ? this.views.super : this.divine ? this.views.divine : this.views.human);
  }
  onForm(s, prev) {
    if (s === 'transformed' || (s === 'start')) { if (!this.divine) { this.divine = true; this.applyForm(); } }
    if (s === 'cooldown' || s === 'human') { if (this.divine) { this.divine = false; this.applyForm(); } if (this.state === 'transform') this.state = 'idle'; this.comboIdx = -1; this.skill = null; if (this.state === 'attack' || this.state === 'skill') this.state = 'idle'; }
    this.g && this.g.onFormChange(s, prev);
  }
  gainPower(v) { this.tf.gain(v); }
  get fxSoul() { return FS_FX.souls[this.soul.id] || FS_FX.souls.yangjian; }
  get grounded() { return this.pos.y <= 0.0001; }
  get busy() { return ['attack', 'skill', 'dodge', 'hurt', 'dead', 'transform'].includes(this.state); }

  autoFace(g) {
    let t = g.lock && g.lock.alive ? g.lock : null; const reach = this.divine ? 8 : 5;
    if (!t) { let bd = reach; for (const e of g.enemies) { if (!e.alive) continue; const d = Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z); const a = Math.abs(angDiff(Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), this.yaw)); if (d < bd && a < 1.6) { bd = d; t = e; } } }
    if (t) this.yaw = Math.atan2(t.pos.x - this.pos.x, t.pos.z - this.pos.z);
  }
  startAttack(i, g) { this.state = 'attack'; this.comboIdx = i; this.t = 0; this.buffer = false; this.slashed = false; this.hitSet.clear(); this.actionId++; this.autoFace(g); g.fx.sound('swing'); }
  startSkill(i, g) {
    const S = this.skills[i]; if (!S || this.cds[i] > 0 || this.busy || !this.grounded || this.skillLocked(i)) return false;
    this.cds[i] = S.cd; this.state = 'skill'; this.skill = S; this.t = 0; this.hitSet.clear(); this.hitCount = -1; this.cast = false; this.slashed = false; this.blasted = false; this.beastCast = false; this.actionId++; this.autoFace(g); g.fx.sound('skill'); return true;
  }
  startTransform(g, sup = false) { // sup：獸神化（扣 2 單位神魂）
    if (['dodge', 'dead', 'transform', 'skill'].includes(this.state) || !this.alive) return false;
    if (!this.tf.tryStart(sup)) { if (g.onTransformDenied) g.onTransformDenied(sup); return false; } // 普攻中、受擊硬直中也能神化（覺醒脫困／接招）
    this.comboIdx = -1; this.buffer = false;
    this.state = 'transform'; this.t = 0; this.iframe = this.tf.T.startDur + 0.2; g.onTransformStart(this); return true;
  }

  update(dt, cmd, g) {
    this.g = g;
    for (const a of [this.skillCd, this.divineCd]) for (let i = 0; i < a.length; i++) a[i] = Math.max(0, a[i] - dt);
    this.dodgeCd = Math.max(0, this.dodgeCd - dt); this.iframe = Math.max(0, this.iframe - dt); this.flashT = Math.max(0, this.flashT - dt);
    this.t += dt; this.tf.update(dt);
    if (this.state === 'dead') { this.deadT += dt; if (this.deadT > P.respawn && !g.gameOver) { this.reset(); g.onHeroRespawn(); } this.animate(dt); return; }
    const mvLen = Math.hypot(cmd.mx, cmd.mz);
    if (cmd.transform) this.startTransform(g, false);
    else if (cmd.superT) this.startTransform(g, true);
    if (!this.busy) {
      if (cmd.dodge && this.dodgeCd <= 0 && this.grounded) {
        this.state = 'dodge'; this.t = 0; this.iframe = P.dodge.iframes; this.dodgeCd = P.dodge.dur + P.dodge.cd;
        if (mvLen > 0.1) this.dodgeDir.set(cmd.mx / mvLen, 0, cmd.mz / mvLen); else this.dodgeDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        g.fx.sound('dodge'); g.fx.vfx && g.fx.vfx.dust(this.pos);
      } else if (cmd.attack && this.grounded) this.startAttack(0, g);
      else if (cmd.skill >= 0) this.startSkill(cmd.skill, g);
      else if (cmd.jump && this.grounded) { this.vy = P.jumpV; g.fx.sound('jump'); }
    } else if (this.state === 'attack' && cmd.attack) this.buffer = true;
    this.blocking = !this.busy && this.grounded && cmd.block;
    const C = this.combo;
    if (this.state === 'transform') {
      if (this.t >= this.tf.T.startDur) { this.state = 'idle'; g.onTransformBurst(this); }
    } else if (this.state === 'attack') {
      const A = C[this.comboIdx];
      if (this.t < A.hitEnd) { _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(A.lunge / A.hitEnd * dt); this.pos.add(_v); }
      if (this.t >= A.hitStart && this.t <= A.hitEnd) this.hitWith(A, g);
      if (this.t >= A.hitStart && !this.slashed) { this.slashed = true; g.fx.slash(this.pos, this.yaw, A.range, A.arcDeg, hex(this.divine ? this.fxSoul.slash : A.heavy ? FS_FX.human.heavy : FS_FX.human.slash), this.divine ? 2.2 : 1); }
      if (this.buffer && this.comboIdx < C.length - 1 && this.t >= A.dur - (A.buffer || 0.15)) this.startAttack(this.comboIdx + 1, g);
      else if (this.t >= A.dur) { this.state = 'idle'; this.comboIdx = -1; }
    } else if (this.state === 'skill') this.updateSkill(dt, g);
    else if (this.state === 'dodge') {
      const D = P.dodge, k = this.divine ? 1.4 : 1; this.pos.addScaledVector(this.dodgeDir, D.dist * k / D.dur * dt);
      this.yaw += angDiff(Math.atan2(this.dodgeDir.x, this.dodgeDir.z), this.yaw) * Math.min(1, dt * 20); this.speedNow = 12;
      if (this.t >= D.dur) this.state = 'idle';
    } else if (this.state === 'hurt') {
      this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.max(0, 1 - dt * 8));
      if (this.t >= P.hurtStun) this.state = 'idle';
    } else {
      if (mvLen > 0.08) {
        this.moveT += dt; const run = cmd.runStick || this.moveT > P.runAfter;
        const sp = (run ? P.run : P.walk) * (this.blocking ? P.block.moveMul : 1) * Math.min(1, mvLen) * (this.divine ? this.tf.T.speedMul : 1);
        this.speedNow = sp; this.running = !!run; this.pos.x += cmd.mx / Math.max(1, mvLen) * sp * dt; this.pos.z += cmd.mz / Math.max(1, mvLen) * sp * dt;
        if (!this.blocking || !g.lock) this.yaw += angDiff(Math.atan2(cmd.mx, cmd.mz), this.yaw) * Math.min(1, dt * P.turn);
        this.state = 'move';
      } else { this.moveT = 0; this.speedNow = 0; this.running = false; this.state = 'idle'; }
      if (this.blocking && g.lock && g.lock.alive) this.yaw = Math.atan2(g.lock.pos.x - this.pos.x, g.lock.pos.z - this.pos.z);
    }
    if (this.vy !== 0 || this.pos.y > 0) { this.vy -= P.gravity * dt; this.pos.y = Math.max(0, this.pos.y + this.vy * dt); if (this.pos.y === 0) { if (this.vy < -3) g.fx.sound('land'); this.vy = 0; } }
    g.world.resolve(this.pos, this.radius);
    this.animate(dt);
  }
  updateSkill(dt, g) {
    const S = this.skill;
    if (S.dash && this.t < S.hitEnd) { _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(S.dash * dt / S.hitEnd); this.pos.add(_v); this.iframe = Math.max(this.iframe, 0.05); this.speedNow = S.dash; }
    if (S.beast && !this.beastCast && this.t >= S.castAt) { this.beastCast = true; if (g.beast) g.beast.cast(this, S); } // 獸神化專屬技能
    if (S.projectile && !this.cast && this.t >= S.castAt) { this.cast = true; g.combat.heroWave(this, S); }
    if (S.mark && !this.cast && this.t >= S.castAt) { this.cast = true; g.combat.tianyan(this, S); }
    else if (S.ring && !S.mark && !S.beast && !this.cast && this.t >= S.castAt) { this.cast = true; g.combat.qiankun(this, S, g.combat.ringTarget(this, S.ring.home)); }
    if (S.fireTrail && this.t < S.hitEnd && (this._ft = (this._ft || 0) + dt) > 0.06) { this._ft = 0; g.fx.vfx.element('fire', { x: this.pos.x, y: -0.7, z: this.pos.z }, 0xff6a2a, 0.5); } // 風火輪火痕
    if (S.nova && !this.cast && this.t >= S.castAt) { this.cast = true; g.combat.shenguang(this, S); }
    if (S.range && this.t >= S.hitStart && this.t <= S.hitEnd) {
      if (S.multiHit) { const per = (S.hitEnd - S.hitStart) / S.multiHit; const k = Math.floor((this.t - S.hitStart) / per); if (k !== this.hitCount) { if (k === 0 && g.fx.pfx) g.fx.pfx.play('spinSlash', this.pos, { y: 0.2, size: this.divine ? 1.4 : 1 }); this.hitCount = k; this.hitSet.clear(); g.fx.slash(this.pos, this.yaw + k * 2.1, S.range, 360, hex(this.divine ? this.fxSoul.slash : FS_FX.human.spin)); } }
      else if (!this.slashed) { this.slashed = true; g.fx.slash(this.pos, this.yaw, S.range + 1, S.arcDeg, hex(this.divine ? this.fxSoul.slash : FS_FX.human.skill), this.divine ? 2 : 1); }
      this.hitWith(S, g);
    }
    if (S.superBlast && !this.blasted && this.t >= S.hitEnd) { this.blasted = true; g.combat.superBlast(this, S); } // 獸神化突進：終點環形爆發
    if (this.t >= S.dur) { this.state = 'idle'; this.skill = null; }
  }
  // 對敵人造成傷害（天眼標記中的敵人受傷 ×1.3）
  damageEnemy(e, mul, A, dir, g) {
    const r = calcDamage(this.atk, mul, e.T.def, { crit: P.crit, critMul: P.critMul });
    if (e.markT > 0) r.dmg = Math.round(r.dmg * (e.markMul || 1.3));
    e.takeHit(r.dmg, r.crit, dir, A.knock, A.stun, !!A.heavy || this.divine, g);
    g.onHeroHit(e, r);
  }
  hitWith(A, g) {
    sweep(this.pos, this.yaw, A.range, A.arcDeg, g.enemies, this.hitSet, (e) => {
      _v.set(e.pos.x - this.pos.x, 0, e.pos.z - this.pos.z).normalize(); this.damageEnemy(e, A.mul, A, _v.clone(), g);
    });
  }
  receiveHit(atk, from, g) {
    if (!this.alive || this.iframe > 0) { if (this.alive && this.iframe > 0) g.onDodged(); return 0; }
    let { dmg } = calcDamage(atk, 1, this.def);
    const dir = Math.atan2(from.x - this.pos.x, from.z - this.pos.z);
    const blocked = this.blocking && Math.abs(angDiff(dir, this.yaw)) < (P.block.arcDeg * Math.PI / 360);
    if (blocked) dmg = Math.max(1, Math.round(dmg * (1 - P.block.reduce)));
    { const tr = this.divine ? (this.tf.T.dr || 0) : 0; if (tr) dmg = Math.max(1, Math.round(dmg * (1 - tr))); } // 神化／獸神化：受傷減免百分比（取代原本的固定加防禦，避免小怪只扣 1 滴）
    { const dr = g.beast ? g.beast.dr(this) : 0; if (dr) dmg = Math.max(1, Math.round(dmg * (1 - dr))); } // 獸神化被動減傷
    this.hp -= dmg; this.flashT = 0.12; this.gainPower(dmg * POWER_GAIN.hurtMul); g.onHeroDamaged(dmg, blocked);
    if (this.hp <= 0) { this.hp = 0; this.alive = false; this.state = 'dead'; this.deadT = 0; this.tf.forceEnd(); g.onHeroDead(); return dmg; }
    if (!blocked && !this.busy && !this.divine) { this.state = 'hurt'; this.t = 0; this.knock.set(this.pos.x - from.x, 0, this.pos.z - from.z).setLength(4); }
    return dmg;
  }
  animate(dt) {
    this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw;
    this.gliding = !!this.wheels && !this.super && ((this.divine && this.state === 'move' && this.running) || (this.state === 'skill' && this.skill && this.skill.wheels)); // 踩風火輪滑行：腳不動
    this.view.animate(this, dt);
    if (this.wheels) { // 風火輪：衝刺技、閃避、神化奔跑時出現，主角踩在輪上
      const on = !this.super && ((this.state === 'skill' && this.skill && this.skill.wheels) || this.state === 'dodge' || (this.divine && this.state === 'move' && this.running)); // 獸神化不踩風火輪
      const W = this.wheels, k = W.userData.k = (W.userData.k || 0) + ((on ? 1 : 0) - (W.userData.k || 0)) * Math.min(1, dt * 12);
      W.visible = k > 0.02; W.scale.setScalar(k * (this.divine ? 1.6 : 1.35)); this.view.root.position.y = k * 0.28;
      for (const w of W.userData.rings) { w.rotation.y += dt * 22; } for (const f of W.userData.flames) f.scale.y = 0.7 + Math.random() * 0.6;
    }
    this.obj.visible = !this.hidden && !(this.iframe > 0 && this.state === 'dodge' && Math.floor(this.t * 30) % 2 === 0);
  }
}
