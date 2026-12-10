// 神化狀態機（規格書第 4 節）：human → start（變身中、無敵）→ transformed（限時）→ end → cooldown → human
// 神魂制：不再有神力進度條。神化扣 1 單位神魂、獸神化扣 2 單位（需已覺醒），冷卻從神化結束開始算；
// 獸神化冷卻＝神化冷卻 × FS_RULES.superCdMul（1.75）。死亡或場景重置時 forceEnd() 安全復原。
import { FS_RULES } from '../config.js';
import { ShenHun } from './ShenHun.js';

export class TransformationStateMachine {
  constructor(soul, onChange) { this.soul = soul; this.onChange = onChange; this.count = 0; this.awakened = false; this.reset(); }
  reset() { this.state = 'human'; this.t = 0; this.cooldown = 0; this.super = false; }
  get T() { return this.super && this.soul.superTransform ? this.soul.superTransform : this.soul.transform; }
  get canSuper() { return this.awakened && !!this.soul.superTransform; }
  get isDivine() { return this.state === 'start' || this.state === 'transformed' || this.state === 'end'; }
  cost(sup) { return ShenHun.cost(sup); }
  canStart(sup) { return this.state === 'human' && this.cooldown <= 0 && (!sup || this.canSuper) && ShenHun.value >= this.cost(sup); }
  get ready() { return this.canStart(false); }       // 可神化（G）
  get superReady() { return this.canStart(true); }   // 可獸神化（H）
  get cdTotal() { return this.soul.transform.cooldown * (this.super ? FS_RULES.superCdMul : 1); }
  get remaining() { return this.state === 'transformed' ? Math.max(0, this.T.duration - this.t) : 0; }
  gain() { /* 舊神力條已移除（保留介面，避免舊呼叫出錯） */ }
  tryStart(sup = false) { if (!this.canStart(sup) || !ShenHun.spend(this.cost(sup))) return false; this.super = !!sup; this.count++; this.set('start'); return true; }
  set(s) { const prev = this.state; this.state = s; this.t = 0; this.onChange && this.onChange(s, prev); }
  update(dt) {
    this.t += dt;
    if (this.state === 'start' && this.t >= this.T.startDur) this.set('transformed');
    else if (this.state === 'transformed' && this.t >= this.T.duration) this.set('end');
    else if (this.state === 'end' && this.t >= this.T.endDur) { this.cooldown = this.cdTotal; this.set('cooldown'); }
    else if (this.state === 'cooldown') { this.cooldown = Math.max(0, this.cooldown - dt); if (this.cooldown <= 0) { this.super = false; this.set('human'); } }
  }
  forceEnd() { if (this.isDivine) { this.cooldown = this.cdTotal; this.set('cooldown'); } }
}
