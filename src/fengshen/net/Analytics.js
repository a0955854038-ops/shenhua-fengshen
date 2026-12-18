// 遊玩統計（匿名）：在線人數、遊玩時間、每關停留時間與遊玩人數。
// 送到同網站的 /api/ping（Cloudflare Pages 的 public/_worker.js 收，存在 D1）。
// ・uid：這台瀏覽器的隨機 ID（存在 localStorage，不含任何個人資料）
// ・sid：每次打開遊戲一個；vid：每次進一關一個
// 網站沒有 /api/ping（本機、Render、claude.ai 裡）就自動停用，不影響遊戲。網址加 ?stats=off 可關閉。
const rid = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24);
const HB = 30000;

export class Analytics {
  constructor() {
    let off = false; try { off = /[?&]stats=off/.test(location.search) || !/^https?:$/.test(location.protocol) || /claude|anthropic/.test(location.hostname); } catch (e) { off = true; }
    this.off = off; this.sid = rid(); this.vid = null; this.stage = null; this.soul = null; this.coop = false; this.fails = 0;
    try { this.uid = localStorage.getItem('fengshen.uid') || rid(); localStorage.setItem('fengshen.uid', this.uid); } catch (e) { this.uid = rid(); }
    this.mobile = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })();
    if (this.off) return;
    this.send('open');
    this.timer = setInterval(() => { if (document.visibilityState === 'visible') this.send('hb'); }, HB);
    // 切到背景／關掉分頁：補送一次，讓最後時間準確（用 sendBeacon，關頁也送得出去）
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.send('hb', null, true); else this.send('hb'); });
    addEventListener('pagehide', () => this.send('hb', null, true));
  }
  body(ev, result) { return JSON.stringify({ uid: this.uid, sid: this.sid, vid: this.vid, stage: this.stage, soul: this.soul, mobile: this.mobile, coop: this.coop, ev, result }); }
  send(ev, result = null, beacon = false) {
    if (this.off) return; const b = this.body(ev, result);
    try {
      if (beacon && navigator.sendBeacon) { navigator.sendBeacon('/api/ping', new Blob([b], { type: 'application/json' })); return; }
      fetch('/api/ping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: b, keepalive: true })
        .then((r) => { if (r.status === 404 || r.status === 405) this.stop(); else this.fails = 0; })
        .catch(() => { if (++this.fails >= 3) this.stop(); });
    } catch (e) { /* 統計失敗不影響遊戲 */ }
  }
  stop() { this.off = true; clearInterval(this.timer); }
  // 進關：開新的一筆關卡紀錄（重新挑戰也算新的一筆）
  stageStart(stage, soul, coop) { if (this.vid) this.stageEnd('leave'); this.stage = stage; this.soul = soul; this.coop = !!coop; this.vid = rid(); this.send('start'); }
  death() { if (this.vid) this.send('death'); }
  // 結束這一關：clear 過關、fail 神魂用盡、leave 中途離開
  stageEnd(result) { if (!this.vid) return; this.send('end', result); this.vid = null; this.stage = null; }
  setSoul(soul) { this.soul = soul; }
}
