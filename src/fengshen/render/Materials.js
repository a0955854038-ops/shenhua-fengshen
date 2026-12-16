// PBR 材質庫：顏色貼圖＋法線貼圖＋粗糙度貼圖（＋AO）。
// 正式素材：Poly Haven（CC0）1K 貼圖，放在 public/assets/ph/textures/<id>/；清單在 public/assets/ph/manifest.json。
// 還沒放素材時，自動改用瀏覽器內程序化生成的替代貼圖（同樣有法線與粗糙度），畫面不會壞掉。
import * as THREE from 'three';
import { fitTexture } from '../../shared/render/texBudget.js';
import { painters } from '../world/Terrain.js';

const BASE = 'assets/ph/';
// 名稱 → Poly Haven 貼圖 id、替代貼圖樣式、色調、一張貼圖覆蓋幾公尺、粗糙度、金屬度
export const PBR_SETS = {
  grass: { ph: 'leafy_grass', fb: 0, tint: '#7a9150', scale: 3.2, rough: 0.95 },
  grassPath: { ph: 'grass_path_2', fb: 0, tint: '#7d8a55', scale: 4, rough: 0.95 },
  forestFloor: { ph: 'forest_ground_04', fb: 1, tint: '#6b5a40', scale: 4, rough: 0.95 },
  dirt: { ph: 'stony_dirt_path', fb: 1, tint: '#8a7356', scale: 3.5, rough: 0.92 },
  mud: { ph: 'muddy_tracks', fb: 1, tint: '#6a5640', scale: 4, rough: 0.85 },
  paving: { ph: 'monastery_stone_floor', fb: 2, tint: '#a29c90', scale: 3.5, rough: 0.85 },
  stonePath: { ph: 'grey_stone_path', fb: 2, tint: '#9a968c', scale: 3, rough: 0.85 },
  plaster: { ph: 'white_plaster_rough_02', fb: 5, tint: '#e8e1d4', scale: 3, rough: 0.9 },
  plasterOld: { ph: 'worn_mossy_plasterwall', fb: 5, tint: '#d8d0c0', scale: 3.5, rough: 0.92 },
  stoneWall: { ph: 'stacked_stone_wall', fb: 8, tint: '#8f8a80', scale: 2.6, rough: 0.88 },
  stoneBlock: { ph: 'japanese_stone_wall', fb: 8, tint: '#b8b0a2', scale: 3, rough: 0.82 },
  wood: { ph: 'weathered_brown_planks', fb: 4, tint: '#7a5a3e', scale: 2.2, rough: 0.8 },
  woodDark: { ph: 'weathered_brown_planks', fb: 4, tint: '#4a3426', scale: 2.2, rough: 0.78 },
  lacquer: { ph: 'rough_wood', fb: 10, tint: '#6e1e16', scale: 2.5, rough: 0.55, phTint: '#c8473a' },
  roof: { ph: 'roof_tiles', fb: 6, tint: '#4c525a', scale: 2.2, rough: 0.7, phTint: '#9aa0a8' },
  rock: { ph: 'rock_face_03', fb: 3, tint: '#8a8578', scale: 7, rough: 0.9 },
  rockyTerrain: { ph: 'rocky_terrain', fb: 3, tint: '#7d776a', scale: 9, rough: 0.92 },
  bark: { ph: 'chinese_cedar_bark', fb: 10, tint: '#5a4232', scale: 1.4, rough: 0.95 },
  lattice: { ph: 'wood_shutter', fb: 4, tint: '#5a3e2a', scale: 1.2, rough: 0.75 },
  gold: { ph: null, fb: 5, tint: '#c99a3a', scale: 2, rough: 0.35, metal: 0.85 },
  bronze: { ph: null, fb: 3, tint: '#4a3e2c', scale: 1.5, rough: 0.45, metal: 0.8 },
  glaze: { ph: null, fb: 5, tint: '#3a2a20', scale: 1.5, rough: 0.3 },
  ridge: { ph: 'roof_tiles', fb: 6, tint: '#3a3e44', scale: 1.2, rough: 0.6, phTint: '#6a6e74' },
  bamboo: { ph: null, fb: 10, tint: '#8aa055', scale: 1.0, rough: 0.6 },
};

let manifest = null, manifestP = null;
const matCache = {};
export function loadManifest() {
  if (!manifestP) manifestP = fetch(BASE + 'manifest.json').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((m) => { manifest = m; if (m) upgradeMaterials(); return m; });
  return manifestP;
}
// 清單晚到時：把已建立、還在用替代貼圖的材質換成 Poly Haven 貼圖
function upgradeMaterials() {
  for (const m of Object.values(matCache)) {
    const S = PBR_SETS[m.name]; if (!S || !S.ph || !hasPH(S.ph) || m.userData.ph) continue;
    m.map = phTex(S.ph, 'Diffuse', true); m.normalMap = phTex(S.ph, 'nor_gl'); m.roughnessMap = phTex(S.ph, 'Rough'); m.roughness = 1;
    if (!m.userData.customColor) m.color.set(S.phTint || '#ffffff'); m.userData.ph = true; m.needsUpdate = true;
  }
}
export const phExt = () => (manifest && manifest.texExt) || 'jpg'; // Poly Haven 貼圖副檔名（匯入工具轉成 webp）
export const hasPH = (id) => !!(manifest && manifest.textures && manifest.textures.includes(id));

const loader = new THREE.TextureLoader(), cache = {};
function phTex(id, map, srgb) {
  const k = id + map; if (cache[k]) return cache[k];
  const t = loader.load(`${BASE}textures/${id}/${id}_${map}_1k.${phExt()}`, (tt) => fitTexture(tt, 512)); // 手機：地面／牆面貼圖縮到 512 t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return (cache[k] = t);
}
// 替代貼圖：用程序化圖案產生 albedo（灰階細節）、法線（由亮度推算高度）、粗糙度
let _P = null; const fbCache = {};
function fallbackTex(idx, size = 256) {
  if (fbCache[idx]) return fbCache[idx]; _P = _P || painters();
  const f = _P[idx], H = new Float32Array(size * size), alb = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), rou = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const c = f(x / size, y / size), i = y * size + x; H[i] = (c[0] + c[1] + c[2]) / 3; const o = i * 4; alb[o] = Math.min(255, c[0] * 2 * 160); alb[o + 1] = Math.min(255, c[1] * 2 * 160); alb[o + 2] = Math.min(255, c[2] * 2 * 160); alb[o + 3] = 255; }
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 3.5, dy = (at(x, y + 1) - at(x, y - 1)) * 3.5, l = Math.hypot(dx, dy, 1), o = (y * size + x) * 4;
    nor[o] = (-dx / l * 0.5 + 0.5) * 255; nor[o + 1] = (dy / l * 0.5 + 0.5) * 255; nor[o + 2] = (1 / l * 0.5 + 0.5) * 255; nor[o + 3] = 255;
    const r = 0.75 + (0.5 - H[y * size + x]) * 0.5; rou[o] = rou[o + 1] = rou[o + 2] = Math.max(0, Math.min(255, r * 255)); rou[o + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return (fbCache[idx] = { map: mk(alb, true), normalMap: mk(nor), roughnessMap: mk(rou) });
}

// 取得材質。幾何的 UV 以「公尺」為單位，貼圖 repeat＝1／scale
export function pbr(name, extra = {}) {
  const key = name + JSON.stringify(extra); if (matCache[key]) return matCache[key];
  const S = PBR_SETS[name]; if (!S) throw new Error('未知材質 ' + name);
  const usePH = S.ph && hasPH(S.ph);
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: S.metal || 0, color: new THREE.Color(usePH ? (S.phTint || '#ffffff') : S.tint), ...extra });
  if (usePH) { m.map = phTex(S.ph, 'Diffuse', true); m.normalMap = phTex(S.ph, 'nor_gl'); m.roughnessMap = phTex(S.ph, 'Rough'); m.roughness = 1; m.userData.ph = true; }
  if (extra.color) m.userData.customColor = true;
  else { const F = fallbackTex(S.fb); m.map = F.map; m.normalMap = F.normalMap; m.roughnessMap = F.roughnessMap; m.roughness = S.rough / 0.75; }
  const rep = 1 / S.scale;
  m.userData.uvScale = rep; m.normalScale.set(1, 1);
  // 每個材質各自的 UV 縮放（共用貼圖物件不能各設 repeat）→ 在著色器裡乘上
  m.onBeforeCompile = (sh) => { sh.uniforms.uvK = { value: rep }; sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv *= uvK;\n#endif\n#ifdef USE_NORMALMAP\n vNormalMapUv *= uvK;\n#endif\n#ifdef USE_ROUGHNESSMAP\n vRoughnessMapUv *= uvK;\n#endif\n').replace('#include <common>', '#include <common>\nuniform float uvK;'); };
  m.customProgramCacheKey = () => 'pbr-uvk';
  m.name = name; return (matCache[key] = m);
}
export function clearMaterialCache() { for (const k in matCache) delete matCache[k]; }
export function ensureNoiseTexture() { return fallbackTex(1); }
