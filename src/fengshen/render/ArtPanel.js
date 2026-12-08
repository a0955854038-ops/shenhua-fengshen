// 美術參數即時調整面板（F9 或網址加 ?art=1 開啟）：光照、天空與霧、色彩、陰影、植被風力、
// 慢速戰鬥測試（時間倍率）、畫質模式、效能數據（FPS、解析度、draw call、三角形數）。
import GUI from 'lil-gui';
import { ART_DEFAULTS, saveArt, resetArt } from './ArtConfig.js';
import { WIND } from '../world/hd/Nature.js';

export class ArtPanel {
  constructor(game) { this.g = game; this.gui = null; addEventListener('keydown', (e) => { if (e.code === 'F9') { e.preventDefault(); this.toggle(); } }); if (/[?&]art=1/.test(location.search)) setTimeout(() => this.toggle(true), 500); }
  toggle(force) {
    if (this.gui && force !== true) { this.gui.destroy(); this.gui = null; return; }
    if (this.gui) return;
    const g = this.g, P = g.pipe, A = P.art, gui = this.gui = new GUI({ title: '美術調整（F9 關閉）', width: 300 });
    gui.domElement.style.zIndex = 80;
    const re = (env) => () => { P.applyArt(env); saveArt(A); };
    const f1 = gui.addFolder('光照');
    f1.add(A, 'sunElevation', 2, 85, 0.5).name('太陽高度').onChange(re(true)); f1.add(A, 'sunAzimuth', 0, 360, 1).name('太陽方位').onChange(re(true));
    f1.add(A, 'sunIntensity', 0, 8, 0.05).name('陽光強度').onChange(re()); f1.addColor(A, 'sunColor').name('陽光顏色').onChange(re());
    f1.add(A, 'envIntensity', 0, 3, 0.05).name('環境光（IBL）').onChange(re()); f1.add(A, 'hemiIntensity', 0, 2, 0.05).name('天地補光').onChange(re());
    f1.add(A, 'exposure', 0.3, 2.5, 0.01).name('曝光').onChange(re());
    const f2 = gui.addFolder('天空與霧');
    f2.add(A, 'skyTurbidity', 1, 20, 0.1).name('大氣混濁度').onChange(re(true)); f2.add(A, 'skyRayleigh', 0, 4, 0.05).name('瑞利散射').onChange(re(true));
    f2.add(A, 'skyMie', 0, 0.05, 0.0005).name('米氏散射').onChange(re(true));
    f2.add(A, 'fogDensity', 0, 0.03, 0.0002).name('霧濃度').onChange(re()); f2.addColor(A, 'fogColor').name('霧顏色').onChange(re()); f2.add(A, 'heightFog', 0, 1, 0.01).name('高度霧').onChange(re());
    const f3 = gui.addFolder('色彩');
    f3.add(A, 'saturation', 0, 2, 0.01).name('飽和度').onChange(re()); f3.add(A, 'contrast', 0.5, 1.6, 0.01).name('對比').onChange(re());
    f3.add(A, 'warmth', -0.2, 0.2, 0.005).name('冷暖').onChange(re()); f3.add(A, 'lift', -0.1, 0.2, 0.005).name('暗部提亮').onChange(re()); f3.add(A, 'vignette', 0, 1, 0.01).name('暗角').onChange(re());
    f3.add(A, 'bloomStrength', 0, 2, 0.01).name('泛光強度').onChange(re()); f3.add(A, 'bloomThreshold', 0, 1.5, 0.01).name('泛光門檻').onChange(re());
    const f4 = gui.addFolder('陰影');
    f4.add(A, 'shadowRange', 20, 160, 1).name('陰影範圍（公尺）').onChange(re()); f4.add(A, 'shadowBias', -0.003, 0.003, 0.00005).name('偏移').onChange(re()); f4.add(A, 'shadowNormalBias', 0, 0.2, 0.001).name('法線偏移').onChange(re());
    const f5 = gui.addFolder('植被'); f5.add(A, 'grassWind', 0, 3, 0.05).name('風力').onChange((v) => { WIND.uStrength.value = v; saveArt(A); });
    // 慢速戰鬥測試
    const T = { timeScale: g.timeScale || 1, slow: () => { T.timeScale = T.timeScale < 1 ? 1 : 0.2; g.timeScale = T.timeScale; ts.updateDisplay(); }, lockRes: false };
    const f6 = gui.addFolder('戰鬥測試');
    const ts = f6.add(T, 'timeScale', 0.05, 1.5, 0.05).name('時間倍率').onChange((v) => { g.timeScale = v; });
    f6.add(T, 'slow').name('慢動作 開／關（0.2 倍）'); f6.add(g.fx.hd, 'enabled').name('正式特效');
    const Qs = { quality: P.qName }; const f7 = gui.addFolder('畫質與效能');
    f7.add(Qs, 'quality', { '電腦高畫質': 'high', '手機中畫質': 'medium', '低階手機效能': 'low' }).name('畫質模式').onChange((q) => g.setQuality ? g.setQuality(q) : P.setQuality(q));
    f7.add(T, 'lockRes').name('鎖定解析度（不自動調整）').onChange((v) => { P.locked = v; });
    const S = { info: '' }; const info = f7.add(S, 'info').name('數據').disable();
    this.timer = setInterval(() => { if (!this.gui) { clearInterval(this.timer); return; } const s = P.stats; S.info = `${s.fps.toFixed(0)} FPS・像素比 ${s.ratio.toFixed(2)}・${s.calls} calls・${(s.tris / 1000).toFixed(0)}k 三角形`; info.updateDisplay(); }, 500);
    const B = { save: () => { saveArt(A); g.banner && g.banner('美術參數已儲存（只影響這個瀏覽器）', 1.5); }, reset: () => { Object.assign(A, resetArt()); P.applyArt(true); gui.controllersRecursive().forEach((c) => c.updateDisplay()); }, export: () => { const t = JSON.stringify(Object.fromEntries(Object.keys(ART_DEFAULTS).map((k) => [k, A[k]])), null, 2); navigator.clipboard && navigator.clipboard.writeText(t); console.log(t); g.banner && g.banner('參數已複製到剪貼簿', 1.5); } };
    gui.add(B, 'save').name('儲存'); gui.add(B, 'reset').name('還原預設'); gui.add(B, 'export').name('匯出參數（複製）');
    [f4, f5, f7].forEach((f) => f.close());
  }
}
