// 神魂：跨關累積的「錢」。存在 localStorage（fengshen.shenhun.v1，會跟著存檔備份）。
// 回魂丹＝神魂 ÷ 1 單位（無條件捨去）；神化、獸神化、死亡都從這裡扣。
import { FS_RULES } from '../config.js';
import { KEYS } from '../storage.js';

export const ShenHun = {
  v: null,
  load() { try { const o = JSON.parse(localStorage.getItem(KEYS.shenhun) || 'null'); this.v = o && Number.isFinite(o.v) ? Math.max(0, Math.floor(o.v)) : FS_RULES.start; } catch (e) { this.v = FS_RULES.start; } return this.v; },
  save() { try { localStorage.setItem(KEYS.shenhun, JSON.stringify({ v: Math.floor(this.v), schemaVersion: 1 })); } catch (e) { /* 無痕模式等：只存在記憶體 */ } },
  get value() { return this.v == null ? this.load() : this.v; },
  set(n) { this.v = Math.max(0, Math.floor(n)); this.save(); },
  add(n) { this.set(this.value + n); return this.v; },
  spend(n) { if (this.value < n) return false; this.set(this.v - n); return true; },
  get unit() { return Math.max(1, FS_RULES.unit); },
  get pills() { return Math.floor(this.value / this.unit); }, // 回魂丹
  cost(sup) { return this.unit * (sup ? FS_RULES.superMul : 1); },
  get deathCost() { return this.unit * FS_RULES.deathMul; },
};
if (typeof window !== 'undefined') { window.addEventListener('storage', (e) => { if (e.key === KEYS.shenhun) ShenHun.v = null; }); }
