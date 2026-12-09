// 神化狀態機（規格書第 4 節）：human → start（變身中、無敵）→ transformed（限時）→ end → cooldown → human
// 神力：命中、受擊累積；滿 power 才能啟動；神化中不累積；冷卻從神化結束開始算。
// 死亡或場景重置時 forceEnd() 安全復原（外觀、技能欄、碰撞由 onChange 回呼處理）。
export class TransformationStateMachine {
  constructor(soul, onChange) { this.soul = soul; this.onChange = onChange; this.count = 0; this.awakened = false; this.reset(); }
  // awakened：已覺醒獸神化（神力條可累積 3 條）
  reset() { this.state = 'human'; this.t = 0; this.power = 0; this.cooldown = 0; this.super = false; }
  get T() { return this.super && this.soul.superTransform ? this.soul.superTransform : this.soul.transform; }
  // 覺醒後：神化條每集滿一次，獸神化條進一格（共 BEAST_BARS 格）。有 1 格＝可神化（用 1 格），格子全滿＝獸神化（全部用掉）
  static BEAST_BARS = 2;
  get canSuper() { return this.awakened && !!this.soul.superTransform; }
  get powerMax() { return this.soul.transform.power * (this.canSuper ? TransformationStateMachine.BEAST_BARS : 1); }
  get bars() { return Math.floor(this.power / this.soul.transform.power); }
  get superNext() { return this.canSuper && this.power >= this.powerMax; }
  get isDivine() { return this.state === 'start' || this.state === 'transformed' || this.state === 'end'; }
  get ready() { return this.state === 'human' && this.cooldown <= 0 && this.power >= this.soul.transform.power; }
  get remaining() { return this.state === 'transformed' ? Math.max(0, this.T.duration - this.t) : 0; }
  gain(v) { if (this.isDivine || this.state === 'cooldown') return; this.power = Math.min(this.powerMax, this.power + v); }
  tryStart() { if (!this.ready) return false; this.super = this.superNext; this.count++; this.power = this.super ? 0 : Math.max(0, this.power - this.soul.transform.power); this.set('start'); return true; } // 神化用 1 格，獸神化用掉全部
  set(s) { const prev = this.state; this.state = s; this.t = 0; this.onChange && this.onChange(s, prev); }
  update(dt) {
    this.t += dt;
    if (this.state === 'start' && this.t >= this.T.startDur) this.set('transformed');
    else if (this.state === 'transformed' && this.t >= this.T.duration) this.set('end');
    else if (this.state === 'end' && this.t >= this.T.endDur) { this.cooldown = this.T.cooldown; this.set('cooldown'); }
    else if (this.state === 'cooldown') { this.cooldown = Math.max(0, this.cooldown - dt); if (this.cooldown <= 0) { this.super = false; this.set('human'); } }
  }
  forceEnd() { if (this.isDivine) { this.cooldown = this.T.cooldown; this.set('cooldown'); } }
}
