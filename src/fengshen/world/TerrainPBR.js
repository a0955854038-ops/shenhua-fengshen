// 第 2～10 關的正式材質（PBR）：沿用各關頂點色（保留每關的色調與氣氛），
// 疊上 Poly Haven 真實貼圖的「細節」（明暗紋理）＋法線貼圖＋粗糙度，用 MeshStandardMaterial 打光。
// 11 種材質層（草、土、石板、岩、木板、白牆、屋瓦、沙、磚、樹葉、樹皮）一張 DataArrayTexture；
// 有 Poly Haven 貼圖的 8 層換成真實貼圖，沙／樹葉沿用程序化貼圖並由亮度推算法線。
// 貼圖第一次用到時才下載（約 5 MB，只在高畫質模式），下載前先用程序化貼圖，下載後直接換掉不需重新編譯。
import * as THREE from 'three';
import { terrainTexture, TERRAIN_SCALE } from './Terrain.js';
import { loadManifest, hasPH, phExt } from '../render/Materials.js';

const LAYERS = 11, SIZE = 512, BASE = 'assets/ph/';
// 材質層 → Poly Haven 貼圖（null＝沿用程序化）
const PH_LAYER = ['leafy_grass', 'stony_dirt_path', 'monastery_stone_floor', 'rock_face_03', 'weathered_brown_planks', 'white_plaster_rough_02', 'roof_tiles', null, 'stacked_stone_wall', null, 'chinese_cedar_bark'];
const ROUGH = [0.95, 0.92, 0.82, 0.88, 0.78, 0.9, 0.62, 0.95, 0.86, 0.85, 0.95];

const U = { uAlb: { value: null }, uNor: { value: null }, uScale: { value: TERRAIN_SCALE }, uNStr: { value: 1.0 } };
let _ready = null;

function arrayTex(data) {
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// 由亮度推算法線（Sobel），粗糙度放在 alpha
function normalFromAlbedo(src, L, out, rough) {
  const b = L * SIZE * SIZE * 4, lum = (x, y) => { x = (x + SIZE) % SIZE; y = (y + SIZE) % SIZE; const i = b + (y * SIZE + x) * 4; return (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) / 255; };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (lum(x + 1, y - 1) + 2 * lum(x + 1, y) + lum(x + 1, y + 1)) - (lum(x - 1, y - 1) + 2 * lum(x - 1, y) + lum(x - 1, y + 1));
    const dy = (lum(x - 1, y + 1) + 2 * lum(x, y + 1) + lum(x + 1, y + 1)) - (lum(x - 1, y - 1) + 2 * lum(x, y - 1) + lum(x + 1, y - 1));
    let nx = -dx * 2.2, ny = -dy * 2.2, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = b + (y * SIZE + x) * 4; out[i] = (nx * 0.5 + 0.5) * 255; out[i + 1] = (ny * 0.5 + 0.5) * 255; out[i + 2] = (nz * 0.5 + 0.5) * 255; out[i + 3] = rough * 255;
  }
}
// 先用程序化貼圖（立即可用）
function initProcedural() {
  if (U.uAlb.value) return;
  const alb = terrainTexture(); U.uAlb.value = alb;
  const src = alb.image.data, nor = new Uint8Array(SIZE * SIZE * 4 * LAYERS);
  for (let L = 0; L < LAYERS; L++) normalFromAlbedo(src, L, nor, ROUGH[L]);
  U.uNor.value = arrayTex(nor);
}
const img = (url) => new Promise((res, rej) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => rej(new Error('載入失敗 ' + url)); im.src = url; });
function pixels(im) { const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, SIZE, SIZE); return x.getImageData(0, 0, SIZE, SIZE).data; }
// 下載 Poly Haven 貼圖並換進材質層
export function loadTerrainPH() {
  if (_ready) return _ready;
  initProcedural();
  _ready = (async () => {
    await loadManifest(); const ext = phExt();
    const alb = new Uint8Array(U.uAlb.value.image.data), nor = new Uint8Array(U.uNor.value.image.data); let n = 0;
    for (let L = 0; L < LAYERS; L++) {
      const id = PH_LAYER[L]; if (!id || !hasPH(id)) continue;
      try {
        const [d, nm, r] = await Promise.all(['Diffuse', 'nor_gl', 'Rough'].map((m) => img(`${BASE}textures/${id}/${id}_${m}_1k.${ext}`)));
        const D = pixels(d), N = pixels(nm), R = pixels(r), b = L * SIZE * SIZE * 4, cnt = SIZE * SIZE; let mr = 0, mg = 0, mb = 0;
        for (let i = 0; i < cnt * 4; i += 4) { mr += D[i]; mg += D[i + 1]; mb += D[i + 2]; } mr /= cnt; mg /= cnt; mb /= cnt;
        // 細節：除以平均色 → 平均值 0.5（跟程序化貼圖一樣），色調交給各關頂點色
        for (let i = 0; i < cnt * 4; i += 4) {
          alb[b + i] = Math.min(255, D[i] / mr * 127); alb[b + i + 1] = Math.min(255, D[i + 1] / mg * 127); alb[b + i + 2] = Math.min(255, D[i + 2] / mb * 127); alb[b + i + 3] = 255;
          nor[b + i] = N[i]; nor[b + i + 1] = N[i + 1]; nor[b + i + 2] = N[i + 2]; nor[b + i + 3] = Math.min(255, 70 + R[i] * 0.75); // 粗糙度不低於 0.27，避免像塑膠
        }
        n++;
      } catch (e) { console.warn('[材質] ' + id, e.message); }
    }
    if (n) { U.uAlb.value = arrayTex(alb); U.uNor.value = arrayTex(nor); }
    return n;
  })();
  return _ready;
}

export function terrainMaterialPBR(params = {}) {
  initProcedural();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...params });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float mtype; varying float vT; varying vec3 vTW; varying vec3 vTN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 tm = modelMatrix;
        #ifdef USE_INSTANCING
        tm = modelMatrix * instanceMatrix;
        #endif
        vTW = (tm * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(tm) * objectNormal); vT = mtype; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform highp sampler2DArray uAlb; uniform highp sampler2DArray uNor; uniform float uScale[11]; uniform float uNStr; varying float vT; varying vec3 vTW; varying vec3 vTN;
      vec4 tNR = vec4(0.5, 0.5, 1.0, 0.9); vec3 tW = vec3(0.0, 1.0, 0.0);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vT < 10.5) {
        float L = floor(vT + 0.5); float sc = uScale[int(L)];
        vec3 w = pow(abs(normalize(vTN)), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4); tW = w;
        vec3 p = vTW / sc; vec2 px = p.zy * vec2(1.0, -1.0), py = p.xz, pz = p.xy * vec2(1.0, -1.0);
        vec3 t; vec4 nX = vec4(0.5, 0.5, 1.0, 0.9), nY = nX, nZ = nX;
        if (w.y > 0.92) { t = texture(uAlb, vec3(py, L)).rgb; nY = texture(uNor, vec3(py, L)); tW = vec3(0.0, 1.0, 0.0); } // 正對某軸：只取一次（省效能）
        else if (w.x > 0.92) { t = texture(uAlb, vec3(px, L)).rgb; nX = texture(uNor, vec3(px, L)); tW = vec3(1.0, 0.0, 0.0); }
        else if (w.z > 0.92) { t = texture(uAlb, vec3(pz, L)).rgb; nZ = texture(uNor, vec3(pz, L)); tW = vec3(0.0, 0.0, 1.0); }
        else { t = texture(uAlb, vec3(px, L)).rgb * w.x + texture(uAlb, vec3(py, L)).rgb * w.y + texture(uAlb, vec3(pz, L)).rgb * w.z; nX = texture(uNor, vec3(px, L)); nY = texture(uNor, vec3(py, L)); nZ = texture(uNor, vec3(pz, L)); }
        tNR = nX * tW.x + nY * tW.y + nZ * tW.z; tNR.xyz = vec3(0.0); // 粗糙度（alpha）先混合，法線各軸分開算
        tNR.a = nX.a * tW.x + nY.a * tW.y + nZ.a * tW.z;
        vec3 N = normalize(vTN);
        vec3 tx = nX.xyz * 2.0 - 1.0, ty = nY.xyz * 2.0 - 1.0, tz = nZ.xyz * 2.0 - 1.0;
        vec3 nW = N + uNStr * (tW.x * vec3(0.0, -tx.y, tx.x) * sign(N.x + 1e-4) + tW.y * vec3(ty.x, 0.0, ty.y) + tW.z * vec3(tz.x, -tz.y, 0.0) * sign(N.z + 1e-4));
        tNR.xyz = normalize(nW);
        float macro = texture(uAlb, vec3(vTW.xz / 53.0, 1.0)).r;
        diffuseColor.rgb *= t * 2.0 * mix(0.82, 1.15, macro);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n      if (vT < 10.5) roughnessFactor = tNR.a;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n      if (vT < 10.5) normal = normalize((viewMatrix * vec4(tNR.xyz, 0.0)).xyz);');
  };
  m.customProgramCacheKey = () => 'terrain-pbr-v1';
  m.userData.terrainPBR = true;
  return m;
}
