// 手機貼圖預算：手機記憶體小，第一關正式美術版原本貼圖約 600MB（134 張 1024），容易讓手機瀏覽器崩潰。
// 在手機上把貼圖縮小後再上傳 GPU（電腦不變）。網址加 ?tex=full 可關閉（測試用）。
import { isTouchDevice } from './renderer.js';

export const MOBILE_TEX = (() => {
  try {
    if (/[?&]tex=full/.test(location.search)) return false; if (/[?&]tex=mobile/.test(location.search)) return true;
    return isTouchDevice() || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  } catch (e) { return false; }
})();

// 把一張貼圖縮到 max 以內（只在手機）；圖片還沒載入就等載入後再縮
export function fitTexture(t, max) {
  if (!MOBILE_TEX || !t || t.userData.__fit) return;
  const img = t.image; const w = img && (img.width || img.naturalWidth), h = img && (img.height || img.naturalHeight);
  if (!w || !h || img.data) return; // 還沒載入或是資料貼圖（DataTexture）就不處理
  t.userData.__fit = true; if (w <= max && h <= max) return;
  const s = max / Math.max(w, h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
  try { cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); } catch (e) { t.userData.__fit = false; return; }
  if (img.close) img.close(); // ImageBitmap：釋放原圖
  t.image = cv; t.needsUpdate = true;
}

// 一個物件底下所有材質的貼圖：顏色貼圖縮到 mapMax，其他（法線、粗糙度、金屬…）縮到 otherMax
export function fitObjectTextures(root, mapMax, otherMax = mapMax) {
  if (!MOBILE_TEX || !root) return; const done = new Set();
  root.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => fitMaterial(m, mapMax, otherMax, done)); });
}
export function fitMaterial(m, mapMax, otherMax = mapMax, done = new Set()) {
  if (!MOBILE_TEX || !m) return;
  for (const k in m) { const t = m[k]; if (t && t.isTexture && !done.has(t)) { done.add(t); fitTexture(t, k === 'map' || k === 'emissiveMap' ? mapMax : otherMax); } }
}
