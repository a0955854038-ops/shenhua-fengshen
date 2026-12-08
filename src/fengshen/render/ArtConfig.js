// 美術參數：每個畫質等級一組預設值，玩家／美術在「美術調整面板」改的值存在 localStorage（只影響自己的瀏覽器）
// 畫質等級：high＝電腦高畫質、medium＝手機中畫質、low＝低階手機效能模式
export const PRESETS = {
  high: { pixelMin: 0.75, pixelMax: 2, shadow: 2048, shadowSoft: true, post: true, bloom: true, smaa: true, envMap: true, density: 1, treeDist: 160, lodNear: 45, targetFps: 60 },
  medium: { pixelMin: 0.55, pixelMax: 1.0, shadow: 1024, shadowEvery: 2, shadowSoft: false, post: true, bloom: false, smaa: false, envMap: true, density: 0.6, treeDist: 120, lodNear: 30, targetFps: 30 },
  low: { pixelMin: 0.45, pixelMax: 0.75, shadow: 0, shadowSoft: false, post: false, bloom: false, smaa: false, envMap: false, density: 0.2, treeDist: 70, lodNear: 16, targetFps: 30 },
};

// 場景光照與色彩（第一關「妖亂村口」：午後微陰、遠山霧氣、暖色陽光）
export const ART_DEFAULTS = {
  sunElevation: 32, sunAzimuth: 215, sunIntensity: 3.2, sunColor: '#ffe2bd',
  skyTurbidity: 6, skyRayleigh: 1.6, skyMie: 0.006, skyMieG: 0.82,
  envIntensity: 0.9, hemiIntensity: 0.35,
  exposure: 0.9, fogDensity: 0.0042, fogColor: '#b4c2cf', heightFog: 0.6,
  saturation: 1.06, contrast: 1.05, warmth: 0.04, vignette: 0.32, lift: 0.0,
  bloomStrength: 0.35, bloomThreshold: 0.92, bloomRadius: 0.5,
  shadowBias: -0.00025, shadowNormalBias: 0.035, shadowRange: 70,
  grassWind: 1.0,
};

const KEY = 'fengshen.art.v1';
export function loadArt() {
  try { return { ...ART_DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) || '{}')) }; } catch (e) { return { ...ART_DEFAULTS }; }
}
export function saveArt(a) {
  const diff = {}; for (const k of Object.keys(ART_DEFAULTS)) if (a[k] !== ART_DEFAULTS[k]) diff[k] = a[k];
  try { localStorage.setItem(KEY, JSON.stringify(diff)); } catch (e) { /* 無痕模式 */ }
}
export function resetArt() { try { localStorage.removeItem(KEY); } catch (e) { /* */ } return { ...ART_DEFAULTS }; }
