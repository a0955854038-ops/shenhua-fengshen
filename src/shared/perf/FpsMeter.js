// FPS／幀耗時統計：tick(dt, ms) 每 period 秒回傳一次 { fps, ms }，其餘回傳 null
export class FpsMeter {
  constructor(period = 0.5) { this.period = period; this.frames = 0; this.acc = 0; this.msAcc = 0; this.fps = 0; this.ms = 0; }
  tick(dt, ms = 0) {
    this.frames++; this.acc += dt; this.msAcc += ms;
    if (this.acc < this.period) return null;
    this.fps = this.frames / this.acc; this.ms = this.msAcc / this.frames; this.frames = 0; this.acc = 0; this.msAcc = 0;
    return { fps: this.fps, ms: this.ms };
  }
}
