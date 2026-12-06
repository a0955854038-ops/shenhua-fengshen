// 共用輸入狀態（兩款遊戲共用）：鍵盤 keys／edges、滑鼠、滾輪、右鍵拖曳旋轉、觸控雙浮動搖桿（左半 move、右半 aim）、虛擬按鈕 btn:*
// 各遊戲繼承後自行實作 poll()，把狀態轉成自己的指令格式。
export class InputCore {
  constructor(el) {
    this.el = el;
    this.keys = new Set(); this.edges = new Set();
    this.mouse = { x: 0, y: 0, down: false, has: false, right: false };
    this.touchMode = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.sticks = { move: null, aim: null }; // {id, ox, oy, x, y}
    this.wheel = 0; this.rot = 0;
    this.bind();
  }
  bind() {
    addEventListener('keydown', (e) => { if (e.repeat) return; this.keys.add(e.code); this.edges.add(e.code); if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });
    const el = this.el;
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') { this.touchMode = true; this.touchStart(e); return; }
      this.mouse.has = true; this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      if (e.button === 0) this.mouse.down = true; if (e.button === 2 || e.button === 1) { this.mouse.right = true; this.mouse.rx = e.clientX; }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') { this.touchMove(e); return; }
      this.mouse.has = true; this.mouse.x = e.clientX; this.mouse.y = e.clientY;
      if (this.mouse.right) { this.rot += (e.clientX - this.mouse.rx) * 0.006; this.mouse.rx = e.clientX; }
    });
    addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') { this.touchEnd(e); return; }
      if (e.button === 0) this.mouse.down = false; if (e.button === 2 || e.button === 1) this.mouse.right = false;
    });
    addEventListener('pointercancel', (e) => this.touchEnd(e));
  }
  // ---- 觸控浮動搖桿：左半移動、右半瞄準（推過門檻自動射擊） ----
  touchStart(e) {
    const left = e.clientX < innerWidth * 0.5; const k = left ? 'move' : 'aim';
    if (this.sticks[k]) return;
    this.sticks[k] = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    this.onStick && this.onStick(k, this.sticks[k]);
  }
  touchMove(e) { for (const k of ['move', 'aim']) { const s = this.sticks[k]; if (s && s.id === e.pointerId) { s.x = e.clientX; s.y = e.clientY; this.onStick && this.onStick(k, s); } } }
  touchEnd(e) { for (const k of ['move', 'aim']) { const s = this.sticks[k]; if (s && s.id === e.pointerId) { this.sticks[k] = null; this.onStick && this.onStick(k, null); } } }
  stickVec(s, r = 60) { if (!s) return [0, 0, 0]; let dx = (s.x - s.ox) / r, dy = (s.y - s.oy) / r; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } return [dx, dy, Math.min(1, m)]; }

  press(name) { this.edges.add('btn:' + name); }
  hold(name, v) { if (v) this.keys.add('btn:' + name); else this.keys.delete('btn:' + name); }
}
