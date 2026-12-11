// 獸神化（第三型態）專屬設計：每位角色 3 個特殊技能＋1 個被動＋走路特效。
// 平衡原則：血量是神化的 2 倍，但攻擊倍率（1.55）比原本的 1.9 低、持續 40 秒、冷卻 30 秒；
// 被動傷害都很小（每跳 0.1～0.5 倍），強在「範圍」與「控制」，不是單體秒殺。
// 特效全部走 Vfx（共用粒子池，數量隨畫質 density 縮放），腳印／水流壽命 1 秒左右，不會累積。
import * as THREE from 'three';
import { FS_FX, hex } from '../config.js';
import { FR } from '../combat/Vfx.js';
import { freezeEnemy } from '../entities/Freeze.js';

// type：breath 吐息（持續錐形）、rings 多發乾坤圈、chain 連鎖閃電、strikes 天雷連擊、beam 直線光束、slam 震地暈眩、orbs 追蹤狐火
// 其餘沿用原本的 dash（突進＋終點爆發）、nova（大範圍）、projectile（飛行波）
export const BEAST = {
  nezha: {
    passive: { name: '全身起火', desc: '身旁 2.6 公尺內的敵人持續受到灼燒', kind: 'burnAura', radius: 2.6, every: 0.5, mul: 0.18, burn: 2 },
    trail: 'fire',
    skills: [
      { name: '噴火・三昧火龍', cd: 8, dur: 1.3, castAt: 0.15, beast: { type: 'breath', range: 8, arcDeg: 70, every: 0.15, mul: 0.62, burn: 4, el: 'fire' } }, // 使用者要求調高：每跳 0.62（原 0.42），射程 8
      { name: '火焰乾坤圈', cd: 9, dur: 0.6, castAt: 0.2, mul: 1.6, knock: 3, stun: 0.3, ring: { speed: 22, range: 14, radius: 0.9, home: 14 }, beast: { type: 'rings', max: 5, range: 14, burn: 3 } },
      { name: '三昧真火・焚天', cd: 13, dur: 0.9, castAt: 0.4, mul: 3.8, knock: 10, stun: 1.0, heavy: true, nova: { range: 11, arcDeg: 360 }, beast: { type: 'burnAll', burn: 4 } },
    ],
  },
  aobing: {
    passive: { name: '水流護體', desc: '受到傷害減少 15%，身旁 3 公尺內的敵人移動變慢', kind: 'slowAura', radius: 3, every: 0.6, mul: 0.1, slow: 0.6, dr: 0.15 },
    trail: 'water', fly: { h: 1.8, serpent: true }, // 飛龍：不走路
    skills: [
      { name: '寒冰吐息', cd: 8, dur: 1.3, castAt: 0.15, beast: { type: 'breath', range: 8, arcDeg: 70, every: 0.15, mul: 0.62, slow: 0.4, freeze: { stacks: 3, time: 2.2 }, el: 'water' } }, // 吐冰：敵人變慢，連續吹到 3 下就結凍 2.2 秒（冰塊包住、不能動不能出招；Boss 約 1 秒）
      { name: '龍尾・橫掃千軍', cd: 7, dur: 1.0, castAt: 0.2, hitStart: 0.25, hitEnd: 0.8, range: 6.5, arcDeg: 360, mul: 1.15, multiHit: 3, knock: 8, stun: 0.6, heavy: true, noSpin: true, beast: { type: 'tailWhip', el: 'water', slow: 0.5 } }, // 甩尾（取代原本的氣功水波）
      { name: '鎖龍・四方龍捲', cd: 14, dur: 1.3, castAt: 0.45, act: 'transform', mul: 1.3, knock: 4, stun: 0.9, heavy: true, beast: { type: 'tornadoes', chains: 8, chainRange: 10, n: 6, speed: 7, life: 2.6, radius: 2.3, every: 0.2, tick: 0.42 } }, // 大招：冰鎖鏈四散纏住敵人，再放出 6 道龍捲風往四方狂掃（取代原本的瀑布）
    ],
  },
  leizhenzi: {
    passive: { name: '雷場', desc: '每秒自動劈向 7 公尺內一名敵人', kind: 'zapAura', radius: 7, every: 1.0, mul: 0.5 },
    trail: 'thunder', fly: true,
    skills: [
      { name: '雷霆萬鈞', cd: 8, dur: 0.6, castAt: 0.2, mul: 2.0, knock: 2, stun: 0.5, beast: { type: 'chain', jumps: 5, range: 12, hop: 6, falloff: 0.85 } },
      { name: '雷翼・霹靂衝', cd: 7, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 5, arcDeg: 360, mul: 3.0, dash: 16, knock: 8, stun: 0.8, heavy: true, superBlast: 5 },
      { name: '九霄神霆', cd: 13, dur: 1.0, castAt: 0.3, mul: 1.5, knock: 4, stun: 0.6, heavy: true, beast: { type: 'strikes', n: 8, range: 12, every: 0.18 } },
    ],
  },
  yangjian: {
    passive: { name: '天眼洞察', desc: '每 1.5 秒自動標記 8 公尺內的敵人（受傷 +20%）', kind: 'markAura', radius: 8, every: 1.5, markMul: 1.2, time: 2 },
    trail: 'light',
    skills: [
      { name: '天眼神光', cd: 8, dur: 0.7, castAt: 0.3, mul: 3.0, knock: 6, stun: 0.6, heavy: true, beast: { type: 'beam', length: 18, width: 1.6 } },
      { name: '開天裂地突', cd: 7, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 5, arcDeg: 360, mul: 3.0, dash: 15, knock: 8, stun: 0.8, heavy: true, superBlast: 5 },
      { name: '法天象地・神光', cd: 13, dur: 0.9, castAt: 0.4, mul: 4.0, knock: 10, stun: 1.0, heavy: true, nova: { range: 12, arcDeg: 360 } },
    ],
  },
  huangtianhua: {
    passive: { name: '金剛不壞', desc: '受到傷害減少 25%', kind: 'none', dr: 0.25 },
    trail: 'earth',
    skills: [
      { name: '玉錘・崩地', cd: 8, dur: 0.8, castAt: 0.35, mul: 2.8, knock: 5, stun: 1.5, heavy: true, beast: { type: 'slam', radius: 6 } },
      { name: '八角鎮山突', cd: 7, dur: 0.55, hitStart: 0.08, hitEnd: 0.4, range: 5, arcDeg: 360, mul: 3.0, dash: 14, knock: 9, stun: 0.9, heavy: true, superBlast: 5.5 },
      { name: '炳靈震天', cd: 13, dur: 1.0, castAt: 0.4, mul: 4.0, knock: 10, stun: 1.2, heavy: true, nova: { range: 12, arcDeg: 360 }, beast: { type: 'aftershock', n: 3, every: 0.35, radius: 7, mul: 0.6 } },
    ],
  },
  daji: {
    passive: { name: '狐魅', desc: '每 1.2 秒魅惑身旁 4 公尺內最近的敵人（暈眩 0.8 秒）', kind: 'charmAura', radius: 4, every: 1.2, stun: 0.8, mul: 0.15 },
    trail: 'fox',
    skills: [
      { name: '狐火燎原', cd: 8, dur: 0.7, castAt: 0.25, mul: 1.3, knock: 2, stun: 0.3, beast: { type: 'orbs', n: 6, range: 13, burn: 2 } },
      { name: '九尾・甩尾橫掃', cd: 7, dur: 1.0, castAt: 0.2, hitStart: 0.25, hitEnd: 0.8, range: 6.5, arcDeg: 360, mul: 1.15, multiHit: 3, knock: 7, stun: 0.6, heavy: true, noSpin: true, beast: { type: 'tailWhip', burn: 2 } }, // 九條尾巴甩一圈（獸形 TailWhip 動作），連打 3 下＋狐火灼燒
      { name: '天狐滅世', cd: 13, dur: 0.9, castAt: 0.4, mul: 3.8, knock: 10, stun: 1.2, heavy: true, nova: { range: 12, arcDeg: 360 }, beast: { type: 'charmAll', stun: 1.2 } },
    ],
  },
};
const KEYS = ['Digit1', 'Digit2', 'Digit3'], IDS = ['tianyan', 'liekong', 'shenguang'];
export function beastSkills(id) {
  const B = BEAST[id]; if (!B) return null;
  return B.skills.map((S, i) => ({ id: IDS[i], key: KEYS[i], unlockLevel: 1, aoe: true, ...JSON.parse(JSON.stringify(S)) }));
}

const _v = new THREE.Vector3();
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// 每幀更新：走路特效、被動、持續型技能（吐息）、灼燒
export class BeastRuntime {
  constructor(g) { this.g = g; this.stepT = 0; this.fxT = 0; this.passT = 0; this.breaths = []; this.timers = []; this.burnT = 0; this.torn = []; this.iceT = 0; }
  get fx() { return this.g.fx; }
  col(h) { return hex((FS_FX.souls[h.soul.id] || {}).elemColor || '#ffe6a0'); }
  hit(h, e, mul, A) { _v.set(e.pos.x - h.pos.x, 0, e.pos.z - h.pos.z).normalize(); h.damageEnemy(e, mul, A || { knock: 1, stun: 0 }, _v.clone(), this.g); }
  near(h, r) { return this.g.enemies.filter((e) => e.alive && !e.T.static && dist(e.pos, h.pos) < r); }
  bolt(a, b, col) { const hd = this.fx.hd; if (hd && hd.enabled) hd.lightning(new THREE.Vector3(a.x, a.y ?? 1.5, a.z), new THREE.Vector3(b.x, b.y ?? 1, b.z), col, { width: 0.16, branches: 2, life: 0.3 }); else this.fx.vfx.strike(b, col); }
  later(t, f) { this.timers.push({ t, f }); }
  burn(e, sec, h) { e.burnT = Math.max(e.burnT || 0, sec); e.burnBy = h; }
  slow(e, mul, sec) { e.slowMul = mul; e.slowT = Math.max(e.slowT || 0, sec); }
  reset() { this.breaths.length = 0; this.timers.length = 0; this.torn.length = 0; }
  update(dt, h) {
    for (let i = this.timers.length - 1; i >= 0; i--) { const T = this.timers[i]; T.t -= dt; if (T.t <= 0) { this.timers.splice(i, 1); T.f(); } }
    // 灼燒：每 0.5 秒一跳（0.12 倍）
    if ((this.burnT += dt) >= 0.5) { this.burnT = 0; for (const e of this.g.enemies) if (e.alive && e.burnT > 0) { e.burnT -= 0.5; if (e.burnBy && e.burnBy.alive) this.hit(e.burnBy, e, 0.12); this.fx.vfx.element('fire', { x: e.pos.x, y: 0, z: e.pos.z }, 0xff7a2a, 0.45); } }
    this.updateTornadoes(dt);
    // 結凍：冰晶閃光（便宜），結凍期間維持緩速
    if ((this.iceT += dt) >= 0.25) { this.iceT = 0; for (const e of this.g.enemies) if (e.alive && e.frozenT > 0) { e.frozenT -= 0.25; this.slow(e, 0.2, 0.4); this.fx.vfx.emit({ fr: FR.star, p: { x: e.pos.x + this.fx.vfx.rnd(0.5), y: 0.4 + Math.random() * 1.4, z: e.pos.z + this.fx.vfx.rnd(0.5) }, life: 0.45, s0: 0.35, s1: 0.1, col: 0xcff4ff }); } }
    for (let i = this.breaths.length - 1; i >= 0; i--) { const B = this.breaths[i]; B.t += dt; B.tick += dt; if (B.t > B.dur || !h.alive) { this.breaths.splice(i, 1); continue; } this.breathTick(h, B, dt); }
    if (h.divine && !h.super && h.alive && BEAST[h.soul.id]) this.divineFx(h, BEAST[h.soul.id].trail, dt); // 一般神化：身上屬性特效（比獸神化少）
    if (!h.super || !h.alive) return;
    const D = BEAST[h.soul.id]; if (!D) return;
    this.walkFx(h, D, dt); this.passive(h, D.passive, dt);
  }
  // ---- 走路特效（巨大感）----
  walkFx(h, D, dt) {
    const V = this.fx.vfx, c = this.col(h), p = h.pos, moving = h.speedNow > 1.2 && (h.state === 'move' || h.state === 'idle'), H = (h.soul.transformed.height || 1.8) * 1.3;
    if (moving && !D.fly && (this.stepT += dt) > 0.42) { // 腳步：揚塵＋輕微震動
      this.stepT = 0; const side = (this._side = -(this._side || 1)), fx = p.x + Math.cos(h.yaw) * 0.35 * side, fz = p.z - Math.sin(h.yaw) * 0.35 * side, fp = { x: fx, y: p.y, z: fz };
      V.dust(fp); if (D.trail === 'earth') { V.dust(fp); V.emit({ fr: FR.smoke, p: { x: fx, y: p.y + 0.06, z: fz }, life: 0.9, s0: 1.2, s1: 1.6, col: 0x6a5a40, flat: true, alpha: true, a: 0.55 }); }
      if (D.trail === 'fire' || D.trail === 'fox') V.emit({ fr: FR.fire, p: { x: fx, y: p.y + 0.05, z: fz }, life: 1.1, s0: 0.8, s1: 0.5, col: D.trail === 'fire' ? 0xff6a1a : 0xff5aa8, flat: true, a: 0.85, flicker: 0.3 }); // 火焰腳印（1 秒就消失）
      if (D.trail === 'light') V.emit({ fr: FR.light, p: { x: fx, y: p.y + 0.05, z: fz }, life: 1.0, s0: 0.9, s1: 0.4, col: 0xffe6a0, flat: true, a: 0.8 });
      if (this.g.cam && this.g.shake) this.g.shake(0.06);
    }
    if ((this.fxT += dt) < 0.14) return; this.fxT = 0;
    if (D.trail === 'fire') V.emit({ fr: FR.flame, p: { x: p.x + V.rnd(0.4), y: p.y + 0.4 + Math.random() * H * 0.8, z: p.z + V.rnd(0.4) }, v: { x: 0, y: 1.6, z: 0 }, life: 0.5, s0: 0.6, s1: 0.15, sx: 0.6, col: 0xff8a2a, flicker: 0.3 }); // 身上火光
    else if (D.trail === 'water') { V.emit({ fr: FR.ring, p: { x: p.x + V.rnd(0.5), y: p.y + 0.08, z: p.z + V.rnd(0.5) }, life: 0.9, s0: 0.6, s1: 2.0, col: 0x7fd8ff, flat: true, a: 0.6 }); if (moving) V.emit({ fr: FR.glow, p: { x: p.x, y: p.y + 0.3, z: p.z }, v: { x: V.rnd(1.2), y: 2.2, z: V.rnd(1.2) }, life: 0.5, s0: 0.5, s1: 0.2, col: 0xbfefff, g: 8 }); } // 水流跟隨
    else if (D.trail === 'thunder') { if (Math.random() < 0.45) V.emit({ fr: FR.bolt, p: { x: p.x + V.rnd(0.9), y: p.y + 1.2 + Math.random() * H, z: p.z + V.rnd(0.9) }, life: 0.18, s0: 1.2, s1: 0.9, col: c, flicker: 0.7 }); if (moving && Math.random() < 0.3) V.emit({ fr: FR.smoke, p: { x: p.x, y: 0.06, z: p.z }, life: 0.6, s0: 0.8, s1: 2.6, col: 0x9a8e7a, flat: true, alpha: true, a: 0.35 }); } // 周圍電光＋飛行下沖氣流
    else if (D.trail === 'fox') { if (Math.random() < 0.5) V.element('fox', { x: p.x + V.rnd(1.2), y: p.y + Math.random() * 1.5, z: p.z + V.rnd(1.2) }, c, 0.35); }
    else if (D.trail === 'light') { if (Math.random() < 0.4) V.emit({ fr: FR.star, p: { x: p.x + V.rnd(0.8), y: p.y + Math.random() * H, z: p.z + V.rnd(0.8) }, v: { x: 0, y: 0.8, z: 0 }, life: 0.6, s0: 0.35, s1: 0.05, col: 0xfff0b0 }); }
    else if (D.trail === 'earth') { if (moving && Math.random() < 0.3) V.emit({ fr: FR.smoke, p: { x: p.x + V.rnd(0.6), y: p.y + 0.2, z: p.z + V.rnd(0.6) }, v: { x: V.rnd(1.5), y: 2.5, z: V.rnd(1.5) }, life: 0.6, s0: 0.3, s1: 0.2, col: 0x8a7a5a, g: 12, alpha: true }); }
  }
  // ---- 一般神化的屬性特效：哪吒火焰、敖丙水流、雷震子電光、楊戩金光、黃天化塵石、妲己狐火 ----
  divineFx(h, el, dt) {
    if ((this.dT = (this.dT || 0) + dt) < 0.16) return; this.dT = 0;
    const V = this.fx.vfx, p = h.pos, c = this.col(h), H = h.soul.transformed.height || 1.8, rx = () => p.x + V.rnd(0.45), rz = () => p.z + V.rnd(0.45), ry = () => p.y + 0.3 + Math.random() * H * 0.85;
    if (el === 'fire') { V.emit({ fr: FR.flame, p: { x: rx(), y: ry(), z: rz() }, v: { x: 0, y: 1.8, z: 0 }, life: 0.45, s0: 0.45, s1: 0.1, sx: 0.6, col: 0xff7a22, flicker: 0.3 }); if (Math.random() < 0.5) V.emit({ fr: FR.glow, p: { x: rx(), y: ry(), z: rz() }, v: { x: V.rnd(0.4), y: 1.2, z: V.rnd(0.4) }, life: 0.6, s0: 0.12, s1: 0.04, col: 0xffc060 }); }
    else if (el === 'water') { const a = performance.now() / 300; V.emit({ fr: FR.glow, p: { x: p.x + Math.cos(a) * 0.7, y: p.y + 0.4 + (a % 1) * H * 0.7, z: p.z + Math.sin(a) * 0.7 }, v: { x: 0, y: 0.6, z: 0 }, life: 0.6, s0: 0.22, s1: 0.06, col: 0x9fe4ff }); if (Math.random() < 0.3) V.emit({ fr: FR.ring, p: { x: p.x, y: p.y + 0.06, z: p.z }, life: 0.7, s0: 0.5, s1: 1.6, col: 0x7fd8ff, flat: true, a: 0.45 }); }
    else if (el === 'thunder') { if (Math.random() < 0.55) V.emit({ fr: FR.bolt, p: { x: p.x + V.rnd(0.6), y: ry(), z: p.z + V.rnd(0.6) }, life: 0.14, s0: 0.8, s1: 0.6, col: c, flicker: 0.7 }); }
    else if (el === 'light') { V.emit({ fr: FR.star, p: { x: rx(), y: ry(), z: rz() }, v: { x: 0, y: 0.7, z: 0 }, life: 0.6, s0: 0.25, s1: 0.04, col: 0xfff0b0 }); }
    else if (el === 'earth') { if (h.speedNow > 1.2 && Math.random() < 0.6) V.emit({ fr: FR.smoke, p: { x: rx(), y: p.y + 0.15, z: rz() }, v: { x: V.rnd(1), y: 1.2, z: V.rnd(1) }, life: 0.6, s0: 0.35, s1: 0.8, col: 0x9a8a6a, alpha: true, a: 0.5 }); else V.emit({ fr: FR.glow, p: { x: rx(), y: ry(), z: rz() }, v: { x: 0, y: 0.6, z: 0 }, life: 0.6, s0: 0.15, s1: 0.04, col: 0xffd890 }); }
    else if (el === 'fox') { if (Math.random() < 0.6) V.element('fox', { x: p.x + V.rnd(0.8), y: ry(), z: p.z + V.rnd(0.8) }, c, 0.25); }
  }
  // ---- 被動 ----
  passive(h, P, dt) {
    if (!P || P.kind === 'none' || (this.passT += dt) < P.every) return; this.passT = 0;
    const c = this.col(h);
    if (P.kind === 'burnAura') for (const e of this.near(h, P.radius)) { this.hit(h, e, P.mul); this.burn(e, P.burn, h); }
    else if (P.kind === 'slowAura') for (const e of this.near(h, P.radius)) { this.hit(h, e, P.mul); this.slow(e, P.slow, 1.0); }
    else if (P.kind === 'zapAura') { const L = this.near(h, P.radius); if (L.length) { const e = L[Math.floor(Math.random() * L.length)]; this.bolt({ x: h.pos.x, y: h.pos.y + 2.4, z: h.pos.z }, { x: e.pos.x, y: 1, z: e.pos.z }, c); this.hit(h, e, P.mul, { knock: 1, stun: 0.2 }); } }
    else if (P.kind === 'markAura') for (const e of this.near(h, P.radius)) { if (!(e.markT > P.time)) { e.markT = P.time; e.markMul = Math.max(e.markMul || 1, P.markMul); } }
    else if (P.kind === 'charmAura') { const L = this.near(h, P.radius).sort((a, b) => dist(a.pos, h.pos) - dist(b.pos, h.pos)); const e = L[0]; if (e) { this.hit(h, e, P.mul, { knock: 0, stun: P.stun, heavy: true }); this.fx.vfx.element('fox', { x: e.pos.x, y: 0.5, z: e.pos.z }, c, 0.6); } }
  }
  // 受到傷害減免（水流護體、金剛不壞）
  dr(h) { const D = h.super && BEAST[h.soul.id]; return D && D.passive.dr || 0; }
  // ---- 技能施放（Hero.updateSkill 在 castAt 呼叫一次）----
  cast(h, S) {
    const B = S.beast, c = this.col(h), V = this.fx.vfx, g = this.g; if (!B) return;
    this.fx.number(h.pos, S.name, 'skillname');
    if (B.type === 'breath') this.breaths.push({ S, B, t: 0, tick: B.every, dur: S.dur - S.castAt, hit: null });
    else if (B.type === 'rings') { const T = this.near(h, B.range).sort((a, b) => dist(a.pos, h.pos) - dist(b.pos, h.pos)).slice(0, B.max); (T.length ? T : [null]).forEach((e, i) => g.combat.qiankun(h, S, e, i * 0.1)); for (const e of T) this.later(0.35, () => e.alive && this.burn(e, B.burn, h)); }
    else if (B.type === 'chain') { let from = { x: h.pos.x, y: h.pos.y + 2.2, z: h.pos.z }, cur = null, mul = S.mul; const used = new Set();
      for (let k = 0; k < B.jumps; k++) { const cand = this.g.enemies.filter((e) => e.alive && !used.has(e) && dist(e.pos, cur ? cur.pos : h.pos) < (cur ? B.hop : B.range)).sort((a, b) => dist(a.pos, from) - dist(b.pos, from)); const e = cand[0]; if (!e) break; used.add(e); const f = from, m = mul; this.later(k * 0.07, () => { this.bolt(f, { x: e.pos.x, y: 1, z: e.pos.z }, c); if (e.alive) this.hit(h, e, m, S); }); from = { x: e.pos.x, y: 1.2, z: e.pos.z }; cur = e; mul *= B.falloff; }
      g.shake(0.25); }
    else if (B.type === 'strikes') { const L = this.near(h, B.range); for (let k = 0; k < B.n; k++) this.later(k * B.every, () => { const alive = L.filter((e) => e.alive); const e = alive.length ? alive[k % alive.length] : null; const p = e ? e.pos : { x: h.pos.x + V.rnd(B.range * 0.7), z: h.pos.z + V.rnd(B.range * 0.7) }; if (this.fx.hd && this.fx.hd.enabled) this.fx.hd.skyStrike(p, c, this.fx); else V.strike(p, c); for (const x of this.g.enemies) if (x.alive && dist(x.pos, p) < 2.2) this.hit(h, x, S.mul, S); g.shake(0.15); }); }
    else if (B.type === 'beam') { const dx = Math.sin(h.yaw), dz = Math.cos(h.yaw);
      for (const e of this.g.enemies) { if (!e.alive) continue; const rx = e.pos.x - h.pos.x, rz = e.pos.z - h.pos.z, along = rx * dx + rz * dz, side = Math.abs(rx * dz - rz * dx); if (along > 0 && along < B.length && side < B.width + (e.radius || 0.5)) this.hit(h, e, S.mul, S); }
      const eye = new THREE.Vector3(h.pos.x, h.pos.y + (h.soul.transformed.height || 1.8) * 1.2, h.pos.z), to = new THREE.Vector3(h.pos.x + dx * B.length, 1.2, h.pos.z + dz * B.length);
      this.fx.beam(eye, to, 0xfff0b0); for (let k = 1; k <= 6; k++) V.emit({ fr: FR.light, p: { x: h.pos.x + dx * B.length * k / 6, y: 1.2, z: h.pos.z + dz * B.length * k / 6 }, life: 0.4, s0: 2.2, s1: 0.4, col: 0xffe6a0 }); g.shake(0.35); }
    else if (B.type === 'slam') { for (const e of this.near(h, B.radius)) this.hit(h, e, S.mul, S); this.fx.shock(h.pos, B.radius, c); this.fx.pfx.play('slam', h.pos, { size: 1.5 }); V.dust(h.pos); V.dust(h.pos); g.shake(0.6); }
    else if (B.type === 'orbs') { const T = this.near(h, B.range).sort((a, b) => dist(a.pos, h.pos) - dist(b.pos, h.pos)).slice(0, B.n);
      T.forEach((e, i) => { const t0 = 0.08 * i, steps = 5; for (let s = 1; s <= steps; s++) this.later(t0 + s * 0.05, () => { const k = s / steps; V.element('fox', { x: h.pos.x + (e.pos.x - h.pos.x) * k, y: 0.6 + Math.sin(k * 3.1) * 1.2, z: h.pos.z + (e.pos.z - h.pos.z) * k }, c, 0.45); }); this.later(t0 + 0.3, () => { if (e.alive) { this.hit(h, e, S.mul, S); this.burn(e, B.burn, h); this.fx.pfx.play('foxFlame', e.pos, { size: 0.8 }); } }); }); }
    else if (B.type === 'aftershock') for (let k = 1; k <= B.n; k++) this.later(k * B.every, () => { for (const e of this.near(h, B.radius)) this.hit(h, e, B.mul, { knock: 3, stun: 0.4 }); this.fx.shock(h.pos, B.radius * (0.6 + k * 0.15), c); g.shake(0.3); });
    else if (B.type === 'tailWhip') { const water = B.el === 'water'; for (let k = 0; k < 3; k++) this.later(0.1 + k * 0.18, () => { const a0 = h.yaw + k * 2.1; for (let j = 0; j < 9; j++) { const a = a0 + j * 0.7, r = 2 + (j % 3) * 1.4, q = { x: h.pos.x + Math.sin(a) * r, y: 0.4 + (j % 3) * 0.3, z: h.pos.z + Math.cos(a) * r }; if (water) V.emit({ fr: FR.glow, p: q, v: { x: Math.sin(a) * 3, y: 2.5, z: Math.cos(a) * 3 }, life: 0.5, s0: 0.5, s1: 0.15, col: 0xbfefff, g: 8 }); else V.element('fox', q, c, 0.4); } this.fx.shock(h.pos, S.range * (0.7 + k * 0.15), c); }); this.later(0.6, () => { for (const e of this.near(h, S.range)) { if (B.burn) this.burn(e, B.burn, h); if (B.slow) this.slow(e, B.slow, 2.5); } }); g.shake(0.3); }
    else if (B.type === 'tornadoes') this.castTornadoes(h, S, B, c);
    else if (B.type === 'burnAll') this.later(0.05, () => { for (const e of this.near(h, S.nova.range)) this.burn(e, B.burn, h); });
    else if (B.type === 'slowAll') this.later(0.05, () => { for (const e of this.near(h, S.nova.range)) this.slow(e, B.slow, B.time); });
    else if (B.type === 'charmAll') this.later(0.05, () => { for (const e of this.near(h, S.nova.range)) { this.hit(h, e, 0.2, { knock: 0, stun: B.stun, heavy: true }); this.fx.vfx.element('fox', { x: e.pos.x, y: 0.5, z: e.pos.z }, c, 0.5); } });
  }
  // ---- 大招：冰鎖鏈四散＋龍捲風狂掃四方 ----
  castTornadoes(h, S, B, c) {
    const V = this.fx.vfx, g = this.g;
    const T = this.near(h, B.chainRange).sort((a, b) => dist(a.pos, h.pos) - dist(b.pos, h.pos)).slice(0, B.chains);
    T.forEach((e, i) => this.later(i * 0.05, () => { if (!e.alive) return; const n = 9; for (let k = 1; k <= n; k++) { const t = k / n; V.emit({ fr: k % 2 ? FR.glow : FR.ring, p: { x: h.pos.x + (e.pos.x - h.pos.x) * t, y: 2.2 - t * 1.2, z: h.pos.z + (e.pos.z - h.pos.z) * t }, life: 0.7, s0: 0.45, s1: 0.3, col: 0xbfe8ff }); } // 鎖鏈：一節一節的冰環
      this.hit(h, e, S.mul, S); this.slow(e, 0.4, 3); }));
    for (let i = 0; i < B.n; i++) { const a = h.yaw + i / B.n * Math.PI * 2; this.later(0.25, () => this.torn.push({ x: h.pos.x + Math.sin(a) * 1.5, z: h.pos.z + Math.cos(a) * 1.5, vx: Math.sin(a) * B.speed, vz: Math.cos(a) * B.speed, t: 0, tick: 0, emit: 0, B, S, h, curve: (i % 2 ? 1 : -1) * 0.9 })); }
    this.fx.shock(h.pos, B.chainRange, c); g.shake(0.6);
  }
  updateTornadoes(dt) {
    const V = this.fx.vfx;
    for (let i = this.torn.length - 1; i >= 0; i--) {
      const o = this.torn[i], B = o.B; o.t += dt; if (o.t > B.life || !o.h.alive) { this.torn.splice(i, 1); continue; }
      const ca = Math.cos(o.curve * dt), sa = Math.sin(o.curve * dt), vx = o.vx * ca - o.vz * sa; o.vz = o.vx * sa + o.vz * ca; o.vx = vx; // 彎彎曲曲往外掃
      o.x += o.vx * dt; o.z += o.vz * dt;
      if ((o.emit += dt) > 0.06) { o.emit = 0; for (let k = 0; k < 2; k++) { const y = Math.random() * 4.5, r = 0.4 + y * 0.35, a = o.t * 9 + k * Math.PI + y; V.emit({ fr: FR.smoke, p: { x: o.x + Math.cos(a) * r, y, z: o.z + Math.sin(a) * r }, v: { x: -Math.sin(a) * 4, y: 2.5, z: Math.cos(a) * 4 }, life: 0.45, s0: 0.7, s1: 1.3, col: 0xd8f2ff, alpha: true, a: 0.55 }); } V.emit({ fr: FR.ring, p: { x: o.x, y: 0.08, z: o.z }, life: 0.35, s0: 1.2, s1: 2.6, col: 0x9fdcff, flat: true, a: 0.5 }); }
      if ((o.tick += dt) >= B.every) { o.tick = 0;
        for (const e of this.g.enemies) { if (!e.alive || Math.hypot(e.pos.x - o.x, e.pos.z - o.z) > B.radius + (e.radius || 0.5)) continue;
          this.hit(o.h, e, B.tick, { knock: 0.6, stun: 0.25 }); this.slow(e, 0.45, 1.5);
          if (!e.isBoss && !e.T.static) { e.pos.x += (o.x - e.pos.x) * 0.25; e.pos.z += (o.z - e.pos.z) * 0.25; } } } // 小怪被捲進龍捲風
    }
  }
  breathTick(h, B, dt) {
    const R = B.B, V = this.fx.vfx, half = R.arcDeg * Math.PI / 360, col = R.el === 'water' ? 0xbfefff : 0xff7a2a;
    for (let i = 0; i < 2; i++) { const a = h.yaw + V.rnd(half), sp = 9 + Math.random() * 4; V.emit({ fr: R.el === 'water' ? FR.glow : FR.fire, p: { x: h.pos.x + Math.sin(h.yaw) * 1.2, y: h.pos.y + 1.6, z: h.pos.z + Math.cos(h.yaw) * 1.2 }, v: { x: Math.sin(a) * sp, y: -0.6, z: Math.cos(a) * sp }, life: R.range / sp, s0: 0.5, s1: 2.0, col, a: 0.85, flicker: R.el === 'water' ? 0 : 0.3 }); }
    if (B.tick < R.every) return; B.tick = 0;
    for (const e of this.g.enemies) { if (!e.alive) continue; const dx = e.pos.x - h.pos.x, dz = e.pos.z - h.pos.z, d = Math.hypot(dx, dz); if (d > R.range + (e.radius || 0.5) || Math.abs(angDiff(Math.atan2(dx, dz), h.yaw)) > half) continue; this.hit(h, e, R.mul, { knock: 0.5, stun: 0.1 }); if (R.burn) this.burn(e, R.burn, h); if (R.slow) this.slow(e, R.slow, 2.5);
      if (R.freeze && !(e.frozenT > 0)) { e.chill = (e.chill || 0) + 1; if (e.chill >= R.freeze.stacks) { e.chill = 0; this.hit(h, e, 0.2, { knock: 0, stun: R.freeze.time, heavy: true }); freezeEnemy(e, R.freeze.time); this.fx.vfx.emit({ fr: FR.burst, p: { x: e.pos.x, y: 1, z: e.pos.z }, life: 0.5, s0: 1.2, s1: 2.4, col: 0xcff4ff }); this.fx.number(e.pos, '結凍', 'skillname'); } } } // 吐冰：連續吹到就結凍
  }
}
