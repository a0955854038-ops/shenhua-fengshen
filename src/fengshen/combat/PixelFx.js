// 像素動畫特效（pixelfx，MIT，https://github.com/patch-gg/pixelfx；圖集由 tools/build-pixelfx.mjs 產生在 public/vfx/pfx/）
// 每個特效是一張逐格動畫圖集，遊戲中以「直立看板」播放（只跟鏡頭左右轉，地面特效保持直立），錨點對齊特效原點。
// 開關與大小在 FS_FX.pixelfx（GM 編輯器可調）。
import * as THREE from 'three';
import { FS_FX } from '../config.js';

const PX = 0.045; // pixelfx 1 像素 ≈ 4.5 公分（原作替身角色約 40px 高）
// 各特效預設大小倍率
const SIZE = { hit: 0.7, crit: 0.75, slam: 1, holyPillar: 1, sunburst: 1.4, smite: 1.1, flamePillar: 0.9, fireRing: 0.95, foxFlame: 1.3, foxCircle: 1, thunderStrike: 0.9, thunderclap: 1.2, zap: 0.8, geyser: 1, splash: 1, poof: 1.1, bigBoom: 1.4, spinSlash: 1.1 };

export class PixelFx {
  constructor(scene) {
    this.scene = scene; this.list = []; this.tex = {}; this.geo = {}; this.man = null; this.ready = false;
    fetch('./vfx/pfx/manifest.json').then((r) => r.json()).then((m) => { this.man = m; const L = new THREE.TextureLoader(); let left = Object.keys(m).length;
      for (const k of Object.keys(m)) L.load(`./vfx/pfx/${k}.webp`, (t) => { t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; this.tex[k] = t; if (--left === 0) this.ready = true; }, undefined, () => { left--; }); }).catch(() => {});
  }
  get on() { const P = FS_FX.pixelfx || {}; return P.enabled !== false && !!this.man; }
  has(k) { return this.on && !!this.tex[k]; }
  geometry(k) { // 單位高度的平面，錨點移到原點
    if (this.geo[k]) return this.geo[k]; const M = this.man[k], W = M.w / M.h, g = new THREE.PlaneGeometry(W, 1); g.translate((0.5 - M.pivot[0]) * W, (M.pivot[1] - 0.5), 0); return (this.geo[k] = g);
  }
  // 播放：p 位置（錨點）、size 大小倍率、y 抬高、flip 左右翻轉、speed 播放速度
  play(k, p, { size = 1, y = 0, flip = Math.random() < 0.5, speed = 1, delay = 0 } = {}) {
    if (!this.has(k)) return false; const M = this.man[k];
    const t = this.tex[k].clone(); t.repeat.set(1 / M.cols, 1 / M.rows); t.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const m = new THREE.Mesh(this.geometry(k), mat), H = M.h * PX * (SIZE[k] || 1) * size * ((FS_FX.pixelfx && FS_FX.pixelfx.scale) || 1);
    m.scale.set(flip ? -H : H, H, H); m.position.set(p.x, (p.y || 0) + y, p.z); m.renderOrder = 6; m.visible = delay <= 0; m.frustumCulled = false;
    this.scene.add(m); this.list.push({ m, t, M, f: 0, speed, delay }); this.frame(this.list[this.list.length - 1], 0); return true;
  }
  frame(q, f) { const M = q.M; const c = f % M.cols, r = Math.floor(f / M.cols); q.t.offset.set(c / M.cols, 1 - (r + 1) / M.rows); }
  update(dt) {
    const cam = this.scene.userData.camPos;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const q = this.list[i];
      if (q.delay > 0) { q.delay -= dt; if (q.delay > 0) continue; q.m.visible = true; }
      q.f += dt * q.M.fps * q.speed; const f = Math.floor(q.f);
      if (f >= q.M.n) { if (q.M.loop && q.loops !== 0) { q.f = 0; q.loops = (q.loops ?? 1) - 1; } else { this.scene.remove(q.m); q.m.material.dispose(); q.t.dispose(); this.list.splice(i, 1); continue; } }
      this.frame(q, Math.min(f, q.M.n - 1));
      if (cam) q.m.rotation.set(0, Math.atan2(cam.x - q.m.position.x, cam.z - q.m.position.z), 0); // 直立看板
    }
  }
  clear() { for (const q of this.list) { this.scene.remove(q.m); q.m.material.dispose(); } this.list.length = 0; }
}
