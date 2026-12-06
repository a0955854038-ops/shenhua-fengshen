// 自動畫質：每 0.5 秒餵一次 FPS，累積 samples 次後取平均決定升降。
// 手機只降不升；電腦平均 > upFps 時最多升一級（避免來回跳）。
export class QualityGovernor {
  constructor({ levels = ['low', 'medium', 'high'], target = 60, mobile = false, samples = 6, downRatio = 0.85, upFps = 58 } = {}) {
    Object.assign(this, { levels, target, mobile, samples, downRatio, upFps });
    this.acc = 0; this.n = 0; this.upgraded = false; this.log = [];
  }
  // 回傳新的畫質名稱，或 null（不變）
  sample(fps, current) {
    this.acc += fps; this.n++;
    if (this.n < this.samples) return null;
    const avg = this.acc / this.n; this.acc = 0; this.n = 0;
    const idx = this.levels.indexOf(current);
    if (avg < this.target * this.downRatio && idx > 0) { const q = this.levels[idx - 1]; this.log.push(`down ${q} @${avg.toFixed(0)}`); return q; }
    if (!this.mobile && !this.upgraded && avg > this.upFps && idx >= 0 && idx < this.levels.length - 1) { this.upgraded = true; const q = this.levels[idx + 1]; this.log.push(`up ${q}`); return q; }
    return null;
  }
}
