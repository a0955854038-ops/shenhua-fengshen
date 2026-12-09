// 神化狀態機（規格書第 4 節）：human → start（變身中、無敵）→ transformed（限時）→ end → cooldown → human
// 神力：命中、受擊累積；滿 power 才能啟動；神化中不累積；冷卻從神化結束開始算。
// 死亡或場景重置時 forceEnd() 安全復原（外觀、技能欄、碰撞由 onChange 回呼處理）。
export class TransformationStateMachine {
  constructor(soul, onChange) { this.soul = soul; this.onChange = onChange; this.count = 0; this.soulPts = 0; this.awakened = false; this.reset(); }
  // soulPts：神魂值（0～300，三條各 100；換關才歸零，死亡重生不歸零）；awakened：已覺醒獸神化
  reset() { this.state = 'human'; this.t = 0; this.power = 0; this.cooldown = 0; this.super = false; }
  get T() { return this.super && this.soul.superTransform ? this.soul.superTransform : this.soul.transform; }
  static SOUL_BAR = 100; static SOUL_BARS = 3;
  get soulMax() { return TransformationStateMachine.SOUL_BAR * TransformationStateMachine.SOUL_BARS; }
  get soulBars() { return Math.floor(this.soulPts / TransformationStateMachine.SOUL_BAR); }
  get superNext() { return this.awakened && !!this.soul.superTransform && this.soulPts >= this.soulMax; } // 神魂值滿三條：按 G 即獸神化
  get isDivine() { return this.state === 'start' || this.state === 'transformed' || this.state === 'end'; }
  get ready() { return this.state === 'human' && this.cooldown <= 0 && (this.superNext || this.power >= this.T.power); }
  get remaining() { return this.state === 'transformed' ? Math.max(0, this.T.duration - this.t) : 0; }
  gain(v) {
    if (this.awakened && this.soul.superTransform && !this.super) this.soulPts = Math.min(this.soulMax, this.soulPts + v * (this.isDivine ? 0.6 : 1)); // 神魂值：神化中也會累積（6 成）
    if (this.isDivine || this.state === 'cooldown') return; this.power = Math.min(this.T.power, this.power + v);
  }
  tryStart() { if (!this.ready) return false; this.super = this.superNext; this.count++; if (this.super) this.soulPts = 0; else this.power = 0; this.set('start'); return true; } // 獸神化只消耗神魂值，神力保留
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
