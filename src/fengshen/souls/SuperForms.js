// 獸神化（第三型態）：覺醒後打怪累積「神魂值」，集滿三條（300）按 G 即進入最終型態。
// 條件：該角色已「覺醒」（通過 awakenStage 關）。妲己第五關覺醒，第 6～10 關每關覺醒一名。
// 最終型態：數值大幅提升、所有普攻與技能都變成範圍型（360 度）。
// 外觀：妲己＝九尾天狐真身（程序化九尾妖狐模型）；其他角色＝神化模型放大＋法相光環／地面法陣（之後換成使用者的 Meshy 模型，
// 放在 public/models/ 後在 SUPER[id].model 填模型 id 即可）。
import * as THREE from 'three';
import { SOULS } from './SoulCatalog.js';
import { JiuweiView } from '../entities/BossModels.js';
import { BEAST, beastSkills } from './BeastForms.js';

export const SUPER_BARS = 3; // 神魂值需要幾條（每條 100）

const SUPER = {
  yangjian: { stage: 10, name: '法天象地・二郎真君', skills: ['天眼・萬象誅滅', '開天裂地突', '法天象地・神光'], combo: ['法相・天罡掃', '法相・迴天斬', '法相・萬刃誅'], line: '封神台上，楊戩天眼全開，法天象地的真君之身終於覺醒。' },
  nezha: { stage: 6, name: '三頭六臂・哪吒', skills: ['乾坤圈・天羅', '風火燎原', '三昧真火・焚天'], combo: ['六臂・槍林', '六臂・綾海', '六臂・火輪崩'], line: '金雞嶺一戰，哪吒蓮花化身再度燃起，現出三頭六臂法身。' },
  leizhenzi: { stage: 7, name: '雷神真身・雷震子', skills: ['萬雷天牢', '雷翼・霹靂衝', '九霄神霆'], combo: ['雷神・震擊', '雷神・雷環', '雷神・天罰'], line: '十絕陣中，雷震子承接聞太師的雷部神力，化為雷神真身。' },
  aobing: { stage: 8, name: '真龍現世・敖丙', skills: ['龍威・寒域', '蒼龍破浪', '萬丈冰淵'], combo: ['真龍・冰爪', '真龍・龍尾', '真龍・嘯海'], line: '九曲黃河陣裡，敖丙龍血甦醒，真龍之身現世。' },
  huangtianhua: { stage: 9, name: '神將天化・炳靈公', skills: ['玉錘・崩天域', '八角鎮山突', '炳靈震天'], combo: ['炳靈・裂地', '炳靈・崩山', '炳靈・鎮嶽'], line: '誅仙陣前，黃天化與八角玉銅錘合而為一，炳靈公神將之身覺醒。' },
  daji: { stage: 5, name: '九尾天狐・真身', fox: true, skills: ['狐火燎原', '九尾魅影殺', '天狐滅世'], combo: ['天狐・爪裂', '天狐・九尾掃', '天狐・魅焰'], line: '九尾伏誅之後，妲己掌握了屬於自己的九尾之力——狐狸真身實體化。' },
};
// 最終型態數值（GM 編輯器可調：各角色 superTransform）
// 血量＝神化的 2 倍；攻擊 1.55（原 1.9）、防禦 +15、速度 1.25（巨大、較沉重）、75 秒、冷卻 30 秒
const SUPER_TF = { power: 100, startDur: 1.6, duration: 75, endDur: 0.8, cooldown: 30, atkMul: 1.55, defAdd: 15, speedMul: 1.25, hpMul: 2.2 };

for (const [id, D] of Object.entries(SUPER)) {
  const S = SOULS[id]; if (!S) continue;
  S.awakenStage = D.stage; S.awakenLine = D.line; S.superDef = D;
  S.beastModel = id + '_s'; S.beastH = D.beastH || 3.2; // 獸形模型（public/models/<id>_s.glb），身高約 3.2 公尺
  S.superTransform = { ...SUPER_TF, hpMul: +((S.transform.hpMul || 1.1) * 2).toFixed(2), ...(D.tf || {}) }; S.beast = BEAST[id];
  S.formNames = [S.formNames[0], S.formNames[1], D.name];
}

// 範圍化：普攻全部 360 度、距離 ×1.3；技能也全部變成環形範圍
export function superCombo(soul) {
  const D = soul.superDef || {};
  return soul.combo.map((A, i) => ({ ...A, name: (D.combo || [])[i] || A.name, arcDeg: 360, range: +(A.range * 1.3).toFixed(2), mul: A.mul, lunge: A.lunge * 0.6 }));
}
export function superSkills(soul) {
  const BS = beastSkills(soul.id); if (BS) return BS; // 獸神化專屬技能（BeastForms.js）
  const D = soul.superDef || {};
  return soul.skillTree.map((S0, i) => {
    const S = { ...S0, unlockLevel: 1, name: (D.skills || [])[i] || S0.name, aoe: true };
    if (S.mark) S.mark = { ...S.mark, arcDeg: 360, range: S.mark.range * 1.3, time: S.mark.time + 2 };
    if (S.ring) S.ring = { ...S.ring, max: Math.max(5, S.ring.max || 0) };
    if (S.nova) { S.nova = { ...S.nova, arcDeg: 360, range: S.nova.range * 1.45 }; S.mul = +(S.mul * 1.3).toFixed(2); }
    if (S.range && !S.nova) { S.arcDeg = 360; S.range = S.range + 2.6; S.mul = +(S.mul * 1.2).toFixed(2); S.superBlast = 5.5; } // 突進技：衝刺沿途環形＋終點爆發
    return S;
  });
}

const add = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

// 其他角色的替代外觀：神化模型放大 1.3 倍，背後法相光環、腳下旋轉法陣、上升光粒
export class SuperView {
  constructor(hero, color) {
    this.hero = hero; this.root = new THREE.Group(); this.inner = new THREE.Group(); this.inner.scale.setScalar(1.3); this.root.add(this.inner);
    const H = (hero.soul.transformed.height || 1.8) * 1.3, c = new THREE.Color(color);
    this.halo = new THREE.Group(); this.halo.position.set(0, H * 0.78, -0.45); this.root.add(this.halo);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 48), add(0xffe6a0, 0.9)); this.halo.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 6, 48), add(c, 0.35)); this.halo.add(r2);
    for (let i = 0; i < 12; i++) { const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.5), add(0xfff0c0, 0.6)); const a = i / 12 * Math.PI * 2; ray.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0); ray.rotation.z = a - Math.PI / 2; this.halo.add(ray); }
    this.ground = new THREE.Group(); this.ground.position.y = 0.04; this.root.add(this.ground);
    for (const [r, w, o] of [[2.2, 0.06, 0.8], [1.7, 0.03, 0.6], [2.6, 0.14, 0.25]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 64), add(r === 2.6 ? c : 0xffe6a0, o)); m.rotation.x = -Math.PI / 2; this.ground.add(m); }
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), add(c, 0.7)); const a = i / 8 * Math.PI * 2; m.position.set(Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95); m.rotation.set(-Math.PI / 2, 0, a + Math.PI / 4); this.ground.add(m); }
    this.motes = []; const mg = new THREE.SphereGeometry(0.05, 5, 4), mm = add(c, 0.9);
    for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(mg, mm); m.userData = { a: Math.random() * 6.28, r: 0.6 + Math.random() * 1.2, y: Math.random() * H, s: 0.8 + Math.random() * 1.4 }; this.root.add(m); this.motes.push(m); }
    this.H = H; this.flyCfg = BEAST[hero.soul.id] && BEAST[hero.soul.id].fly; if (this.flyCfg === true) this.flyCfg = { h: 1.0 }; this.fly = !!this.flyCfg; this.haloY = this.halo.position.y;
  }
  get radiusMul() { return this.hero.views.beast ? 1.7 : 1.3; }
  animate(h, dt) {
    const bv = this.hero.views.beast, dv = this.hero.views.divine, v = bv || dv; // 有獸形模型就用獸形，否則神化模型放大 1.3 倍
    if (bv && dv.root.parent === this.inner) this.inner.remove(dv.root);
    if (v.root.parent !== this.inner) { this.inner.add(v.root); this.inner.scale.setScalar(bv ? 1 : 1.3); if (bv) { this.H = this.hero.soul.beastH; this.haloY = this.H * 0.9; this.halo.position.set(0, this.haloY, -0.9); this.halo.scale.setScalar(1.3); } }
    if (this.fly) { // 飛行：雷震子（離地 1m）、敖丙飛龍（離地 1.8m，龍身擺動、前傾、轉彎側傾）
      const F = this.flyCfg, now = performance.now() / 1000, y = F.h + Math.sin(now * (F.serpent ? 1.6 : 2.4)) * (F.serpent ? 0.3 : 0.15); this.inner.position.y = y; this.halo.position.y = this.haloY + y;
      if (F.serpent) { const sp = Math.min(1, (h.speedNow || 0) / 8), dy = ((h.yaw - (this._ly ?? h.yaw) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; this._ly = h.yaw;
        this._roll = (this._roll || 0) + (Math.max(-0.5, Math.min(0.5, -dy / Math.max(dt, 1e-3) * 0.08)) - (this._roll || 0)) * Math.min(1, dt * 4);
        this.inner.rotation.set(-0.22 * sp + Math.sin(now * 1.6 + 1) * 0.04, Math.sin(now * 2.2) * (0.04 + 0.04 * sp), this._roll); } // 模型自帶 Fly 動作，程式擺動減小
    }
    if (bv) this.halo.scale.setScalar(1.3 + Math.sin(performance.now() / 333) * 0.05);
    v.animate(h, dt);
    const t = performance.now() / 1000; this.halo.rotation.z = t * 0.6; this.ground.rotation.y = -t * 0.8; if (!bv) this.halo.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    for (const m of this.motes) { const u = m.userData; u.y += dt * u.s; if (u.y > this.H * 1.1) u.y = 0; u.a += dt * 0.9; m.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r); m.scale.setScalar(1 - u.y / (this.H * 1.2)); }
  }
}

// 妲己：九尾天狐真身（實體化，高約 3.6 公尺）
export class FoxHeroView {
  constructor() { this.v = new JiuweiView(3.6); this.v.rage = 2; this.root = this.v.root; }
  get radiusMul() { return 2; }
  animate(h, dt) {
    const s = h.state; let act = 'idle', o = {};
    if (s === 'move') act = h.speedNow > 6 ? 'run' : 'walk';
    else if (s === 'attack' || s === 'skill' || s === 'transform') { act = 'attack'; o = { key: 'a' + h.actionId, ts: 1.6 }; }
    else if (s === 'hurt') { act = 'hurt'; o = { key: 'h' + h.t.toFixed(0) }; }
    else if (s === 'dead') act = 'death';
    else if (s === 'dodge') act = 'run';
    this.v.playAct(act, o); this.v.update(dt);
  }
}

// 有獸形模型（public/models/<id>_s.glb）就用獸形；沒有模型檔時，妲己用程序化九尾狐、其他用神化模型放大
export function makeSuperView(hero, colorOf) { return hero.soul.superDef && hero.soul.superDef.fox && !hero.soul.beastModel ? new FoxHeroView() : new SuperView(hero, colorOf); }
