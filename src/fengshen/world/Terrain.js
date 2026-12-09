// 地形質感強化（第一～五關）：不改原本的地圖程式，只在地圖建好後加工——
// 1) 依頂點顏色＋面朝向自動判斷材質（草地、黃土、石板、岩石、木板、灰泥牆、屋瓦、沙灘、磚牆、樹葉、樹皮），
//    用「三向投影」把程序化生成的細節貼圖疊上去（保留原本配色，只增加紋理），再加大範圍明暗變化打破單調。
// 2) 在草地／泥地／石板上散佈草叢（會隨風擺動）、小石子、岩塊、野花，數量依關卡主題調整。
// 貼圖全部在瀏覽器裡用程式畫出來（不下載、無授權問題），所有關卡共用一份。
import * as THREE from 'three';

export const T = { GRASS: 0, DIRT: 1, PAVING: 2, ROCK: 3, PLANK: 4, PLASTER: 5, ROOF: 6, SAND: 7, BRICK: 8, LEAF: 9, BARK: 10, NONE: 11 };
const LAYERS = 11, SIZE = 512;
// 每種材質一張貼圖覆蓋幾公尺
const SCALE = [2.6, 3.2, 3.4, 6.5, 2.2, 4.0, 2.0, 3.0, 3.6, 2.2, 1.6];
export const TERRAIN_SCALE = SCALE;

// ---------- 可無縫拼接的雜訊 ----------
function lattice(seed, n) { const a = new Float32Array(n * n); let s = seed >>> 0 || 1; for (let i = 0; i < a.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; a[i] = s / 4294967296; } return a; }
function makeNoise(seed) {
  const grids = {};
  const at = (p) => grids[p] || (grids[p] = lattice(seed * 31 + p * 7919, p));
  // u,v ∈ [0,1)，period＝格子數（整數 → 可拼接）
  const n = (u, v, p) => {
    const g = at(p), x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = g[y0 * p + x0], b = g[y0 * p + x1], c = g[y1 * p + x0], d = g[y1 * p + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const fbm = (u, v, p, oct = 4, gain = 0.5) => { let s = 0, amp = 1, tot = 0; for (let o = 0; o < oct; o++) { s += n(u, v, p << o) * amp; tot += amp; amp *= gain; } return s / tot; };
  return { n, fbm };
}
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
// Voronoi（可拼接）：回傳 [到最近點距離, 到第二近距離, 格子 id]
function voronoi(u, v, pts, cells) {
  let d1 = 9, d2 = 9, id = 0;
  for (const [px, py, k] of pts) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const dx = px + ox - u, dy = py + oy - v, d = Math.sqrt(dx * dx + dy * dy);
    if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
  }
  return [d1 * cells, d2 * cells, id];
}

// 每張貼圖輸出亮度（0.5 為中性，會乘上原本顏色）與輕微色偏
export function painters() {
  const N = makeNoise(7), N2 = makeNoise(19), N3 = makeNoise(53);
  const flagPts = []; { const r = lattice(99, 40); for (let i = 0; i < 26; i++) flagPts.push([r[i], r[i + 13 > 39 ? i - 13 : i + 13], i]); }
  const pebPts = []; { const r = lattice(333, 200); for (let i = 0; i < 90; i++) pebPts.push([r[i], r[i + 100], i]); }
  return [
    // 0 草地：細碎草葉＋深淺斑塊
    (u, v) => { const base = N.fbm(u, v, 4, 4), blade = N2.n(u, v, 96) * 0.55 + N2.n(u, v, 192) * 0.45, patch = N3.fbm(u, v, 2, 3), dry = clamp((N3.fbm(u + 0.31, v, 3, 3) - 0.52) * 4); const l = 0.28 + base * 0.26 + blade * 0.38 + (patch - 0.5) * 0.2; return [l * (0.9 + dry * 0.35), l * (1.06 - dry * 0.04), l * (0.86 - dry * 0.12)]; },
    // 1 黃土：顆粒＋小石子
    (u, v) => { let l = 0.38 + N.fbm(u, v, 6, 5) * 0.26 + N2.n(u, v, 256) * 0.1; const [d] = voronoi(u, v, pebPts, 10); if (d < 0.12) l += (0.12 - d) * 1.3 - 0.06; return [l * 1.03, l, l * 0.95]; },
    // 2 石板路：不規則石塊＋深色縫隙
    (u, v) => { const [d1, d2, id] = voronoi(u, v, flagPts, 5); const edge = d2 - d1; const cell = lattice(5000 + id, 2)[0]; let l = 0.36 + cell * 0.3 + N.fbm(u, v, 8, 4) * 0.2; if (edge < 0.08) l *= 0.3 + edge / 0.08 * 0.7; l -= N3.n(u, v, 12) * 0.06; return [l, l * 0.99, l * 0.96]; },
    // 3 岩石：裂紋＋層理
    (u, v) => { const f = N.fbm(u, v, 3, 5, 0.55), r = 1 - Math.abs(N2.fbm(u, v, 4, 4) * 2 - 1); let l = 0.3 + f * 0.36 + Math.pow(r, 6) * -0.18 + Math.sin((v + f * 0.25) * Math.PI * 14) * 0.03; return [l, l * 0.98, l * 0.95]; },
    // 4 木板：橫向木板＋木紋＋接縫
    (u, v) => { const row = Math.floor(v * 6), vv = v * 6 - row, off = lattice(800 + row, 1)[0]; const grain = N.n((u + off) % 1, v, 3) * 0.5 + N2.n((u + off) % 1, (v * 6 % 1), 2) * 0.2; const ring = Math.sin((vv + grain * 1.6) * Math.PI * 9) * 0.06; let l = 0.42 + off * 0.12 + ring + N3.fbm(u, v, 32, 2) * 0.12; if (vv < 0.05 || vv > 0.96) l *= 0.55; const seam = (u * 2 + off) % 1; if (seam < 0.012) l *= 0.6; return [l * 1.04, l, l * 0.92]; },
    // 5 灰泥牆：平滑起伏＋水漬
    (u, v) => { let l = 0.5 + (N.fbm(u, v, 4, 4) - 0.5) * 0.14 + (N2.n(u, v, 128) - 0.5) * 0.05; const stain = clamp((N3.fbm(u, v * 0.5, 3, 3) - 0.55) * 3); l -= stain * 0.12 * (1 - v); return [l, l * 0.99, l * 0.96]; },
    // 6 屋瓦：一排排筒瓦（沿 v 往下）
    (u, v) => { const cols = 10, rows = 8, cu = u * cols, cx = cu - Math.floor(cu), rv = v * rows, ry = rv - Math.floor(rv); let l = 0.28 + Math.sin(cx * Math.PI) * 0.3; l *= 0.7 + ry * 0.35; if (ry > 0.9) l *= 0.6; l += (N.n(u, v, 64) - 0.5) * 0.08 + (lattice(900 + Math.floor(cu) + Math.floor(rv) * 13, 1)[0] - 0.5) * 0.1; return [l, l, l * 1.02]; },
    // 7 沙灘：細沙＋風紋
    (u, v) => { const rip = Math.sin((v + N.fbm(u, v, 2, 2) * 0.3) * Math.PI * 22) * 0.04; const l = 0.47 + rip + (N2.n(u, v, 256) - 0.5) * 0.14 + (N3.fbm(u, v, 4, 3) - 0.5) * 0.1; return [l * 1.02, l, l * 0.94]; },
    // 8 磚牆：錯縫砌磚＋灰縫
    (u, v) => { const rows = 8, r = Math.floor(v * rows), vv = v * rows - r, uu = u * 4 + (r % 2) * 0.5, c = Math.floor(uu), cu = uu - c; const tone = lattice(1200 + ((c % 4) + 4) % 4 + r * 7, 1)[0]; let l = 0.32 + tone * 0.32 + N.fbm(u, v, 16, 3) * 0.18 - (1 - vv) * 0.05; if (vv < 0.09 || cu < 0.04) l = 0.18 + N2.n(u, v, 64) * 0.08; return [l, l * 0.98, l * 0.95]; },
    // 9 樹葉：葉片團塊
    (u, v) => { const a = N.fbm(u, v, 12, 3), b = N2.n(u, v, 48); const l = 0.3 + Math.pow(a, 1.4) * 0.45 + b * 0.18; return [l * 0.95, l * 1.05, l * 0.9]; },
    // 10 樹皮：縱向裂紋
    (u, v) => { const s = N.n(u, v, 1) * 0.0, cr = N2.fbm(u, v * 0.15 + 0.5, 12, 3); let l = 0.36 + N3.fbm(u, v, 6, 3) * 0.2 + s; if (cr < 0.42) l *= 0.55 + cr; return [l, l * 0.97, l * 0.93]; },
  ];
}

let _tex = null;
export function terrainTexture() {
  if (_tex) return _tex;
  const data = new Uint8Array(SIZE * SIZE * 4 * LAYERS), P = painters();
  for (let L = 0; L < LAYERS; L++) {
    const f = P[L], base = L * SIZE * SIZE * 4;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const c = f(x / SIZE, y / SIZE), i = base + (y * SIZE + x) * 4;
      data[i] = clamp(c[0]) * 255; data[i + 1] = clamp(c[1]) * 255; data[i + 2] = clamp(c[2]) * 255; data[i + 3] = 255;
    }
  }
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, LAYERS);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (_tex = t);
}

// ---------- 依顏色＋朝向判斷材質 ----------
const _c = new THREE.Color(), _hsl = {};
export function classify(r, g, b, ny, y, instanced) {
  _c.setRGB(r, g, b); _c.getHSL(_hsl, THREE.SRGBColorSpace); /* 頂點色是線性空間，換回 sRGB 再判斷 */ const h = _hsl.h * 360, s = _hsl.s, l = _hsl.l;
  if (s > 0.6 && l > 0.5) return T.NONE; // 燈籠、金飾、火光等亮色保留原樣
  const green = h >= 65 && h <= 170 && s > 0.12, blue = h >= 190 && h <= 265 && s > 0.1, red = (h < 15 || h > 335) && s > 0.35, brown = (h < 60 || h > 330) && s > 0.15, gray = !green && !blue && !brown;
  if (instanced) return green ? T.LEAF : (brown || l < 0.25 ? T.BARK : T.ROCK);
  if (ny > 0.8) { // 地面、平台頂
    if (green) return T.GRASS;
    if (red) return T.PLANK;
    if (brown) { if (y > 0.25) return T.PLANK; if (h >= 33 && h <= 60 && l > 0.6) return T.SAND; return T.DIRT; }
    return T.PAVING;
  }
  if (ny > 0.3) { // 斜面：屋頂、山坡
    if (green) return T.GRASS;
    if (red || blue || (brown && s > 0.4) || (l < 0.3 && y > 1)) return T.ROOF;
    if (brown) return T.DIRT;
    return T.ROCK;
  }
  // 牆面、柱子
  if (green) return T.LEAF;
  if (red) return T.PLANK;
  if (brown) return l > 0.6 && s < 0.4 ? T.PLASTER : T.PLANK;
  if (gray || blue) return l > 0.62 ? T.PLASTER : l > 0.28 ? T.BRICK : T.ROCK;
  return T.ROCK;
}
export function tagGeometry(geo, instanced = false) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color; if (!pos || !nor || !col) return geo;
  const n = pos.count, out = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { // 非索引幾何：每三個頂點一個三角形，整個三角形同一種材質
    const ny = (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2)) / 3, y = Math.min(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2));
    let t = classify(col.getX(i), col.getY(i), col.getZ(i), ny, y, instanced);
    if (t === T.PAVING && !instanced) { // 整片大地（灰色）用泥土，不要變成石板廣場
      const ax = pos.getX(i), az = pos.getZ(i), area = Math.abs((pos.getX(i + 1) - ax) * (pos.getZ(i + 2) - az) - (pos.getX(i + 2) - ax) * (pos.getZ(i + 1) - az)) / 2;
      if (area > 2000) t = T.DIRT;
    }
    out[i] = out[i + 1] = out[i + 2] = t;
  }
  geo.setAttribute('mtype', new THREE.BufferAttribute(out, 1)); return geo;
}

// ---------- 三向投影貼圖材質 ----------
export function terrainMaterial(params = {}) { return terrainMaterialBase(params); }
function terrainMaterialBase(params = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...params });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTex = { value: terrainTexture() }; sh.uniforms.uScale = { value: SCALE };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float mtype; varying float vT; varying vec3 vTW; varying vec3 vTN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 tm = modelMatrix;
        #ifdef USE_INSTANCING
        tm = modelMatrix * instanceMatrix;
        #endif
        vTW = (tm * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(tm) * objectNormal); vT = mtype; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray uTex; uniform float uScale[11]; varying float vT; varying vec3 vTW; varying vec3 vTN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vT < 10.5) {
        float L = floor(vT + 0.5); float sc = uScale[int(L)];
        vec3 w = pow(abs(normalize(vTN)), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4);
        vec3 p = vTW / sc;
        vec3 t;
        if (w.y > 0.92) t = texture(uTex, vec3(p.xz, L)).rgb; // 地面、牆面大多是正對某個軸：只取一次貼圖（省效能）
        else if (w.x > 0.92) t = texture(uTex, vec3(p.zy * vec2(1.0, -1.0), L)).rgb;
        else if (w.z > 0.92) t = texture(uTex, vec3(p.xy * vec2(1.0, -1.0), L)).rgb;
        else t = texture(uTex, vec3(p.zy * vec2(1.0, -1.0), L)).rgb * w.x + texture(uTex, vec3(p.xz, L)).rgb * w.y + texture(uTex, vec3(p.xy * vec2(1.0, -1.0), L)).rgb * w.z;
        float macro = texture(uTex, vec3(vTW.xz / 53.0, 1.0)).r;
        diffuseColor.rgb *= t * 2.0 * mix(0.78, 1.2, macro);
      }`);
  };
  m.customProgramCacheKey = () => 'terrain-v2';
  return m;
}

// ---------- 散佈細節 ----------
let _grassTex = null;
export function grassTexture() {
  if (_grassTex) return _grassTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); const r = lattice(4242, 400);
  for (let i = 0; i < 70; i++) {
    const bx = 6 + r[i] * 116, h = 50 + r[i + 70] * 74, lean = (r[i + 140] - 0.5) * 34, w = 2 + r[i + 210] * 3.2, sh = 150 + Math.floor(r[i + 280] * 105);
    x.fillStyle = `rgb(${sh + 30 > 255 ? 255 : sh + 30},${sh + 30 > 255 ? 255 : sh + 30},${sh + 30 > 255 ? 255 : sh + 30})`; x.beginPath(); x.moveTo(bx - w, 128); x.quadraticCurveTo(bx + lean * 0.3, 128 - h * 0.6, bx + lean, 128 - h); x.quadraticCurveTo(bx + lean * 0.3 + w * 0.4, 128 - h * 0.6, bx + w, 128); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_grassTex = t);
}
export function tuftGeometry() {
  const parts = []; for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(1, 1, 1, 2); g.translate(0, 0.5, 0); g.rotateY((k / 3) * Math.PI); parts.push(g); }
  const pos = [], uv = [], idx = []; let o = 0;
  for (const g of parts) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); uv.push(u.getX(i), u.getY(i)); } const ia = g.index.array; for (let j = 0; j < ia.length; j += 3) idx.push(ia[j] + o, ia[j + 1] + o, ia[j + 2] + o, ia[j] + o, ia[j + 2] + o, ia[j + 1] + o); o += p.count; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]), 3)); // 法線朝上：草叢的光照跟地面一致
  return geo;
}
function swayMaterial() {
  const m = new THREE.MeshLambertMaterial({ map: grassTexture(), alphaTest: 0.5 });
  const u = { uTime: { value: 0 } }; m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = u.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 ip = instanceMatrix[3].xyz; float k = position.y * position.y; transformed.x += sin(uTime * 1.7 + ip.x * 0.35 + ip.z * 0.2) * 0.14 * k; transformed.z += cos(uTime * 1.3 + ip.z * 0.31) * 0.09 * k; }
      #endif`);
  };
  m.customProgramCacheKey = () => 'tuft-v1';
  return m;
}

const THEMES = {
  s1: { grass: 7000, flowers: 650, pebbles: 500, rocks: 70, tuft: [0.3, 0.65], tint: [1, 1, 1], on: [T.GRASS], pebOn: [T.DIRT, T.GRASS, T.PAVING], flowerCols: [0xf0a0c0, 0xfff2a0, 0xffffff, 0xc8a0f0] },
  s2: { grass: 2600, flowers: 120, pebbles: 900, rocks: 90, tuft: [0.35, 0.75], tint: [1.05, 1.02, 0.85], on: [T.GRASS], pebOn: [T.SAND, T.DIRT], flowerCols: [0xffffff, 0xfff2a0] },
  s3: { grass: 5200, flowers: 0, pebbles: 700, rocks: 220, tuft: [0.35, 0.8], tint: [0.9, 1, 0.95], on: [T.GRASS], pebOn: [T.DIRT, T.GRASS, T.ROCK, T.PAVING] },
  s4: { grass: 3600, flowers: 0, pebbles: 700, rocks: 130, tuft: [0.3, 0.6], tint: [1.15, 1.0, 0.75], on: [T.GRASS, T.DIRT], pebOn: [T.DIRT, T.PAVING, T.GRASS] },
  // 第二部（第六～十關）
  s6: { grass: 3200, flowers: 0, pebbles: 900, rocks: 120, tuft: [0.3, 0.7], tint: [1.3, 1.0, 0.55], on: [T.DIRT, T.GRASS], pebOn: [T.DIRT, T.PAVING], rockOn: [T.DIRT], rockMax: 0.9 }, // 金雞嶺：秋草
  s7: { grass: 900, flowers: 0, pebbles: 900, rocks: 90, tuft: [0.2, 0.45], tint: [0.85, 0.8, 1.1], on: [T.DIRT, T.PAVING], pebOn: [T.DIRT, T.PAVING], rockOn: [T.DIRT, T.PAVING], rockMax: 0.8 }, // 十絕陣：枯草
  s8: { grass: 300, flowers: 0, pebbles: 1500, rocks: 80, tuft: [0.25, 0.5], tint: [1.2, 1.05, 0.6], on: [T.DIRT], pebOn: [T.SAND, T.DIRT, T.PAVING], rockOn: [T.SAND, T.DIRT], rockMax: 0.8 }, // 九曲黃河陣：黃沙
  s9: { grass: 600, flowers: 0, pebbles: 1100, rocks: 130, tuft: [0.2, 0.45], tint: [1.1, 0.7, 0.65], on: [T.DIRT, T.PAVING], pebOn: [T.DIRT, T.PAVING, T.ROCK], rockOn: [T.DIRT, T.PAVING], rockMax: 0.9 }, // 誅仙陣：血色荒地
  s10: { grass: 0, flowers: 0, pebbles: 0, rocks: 0, tuft: [0.3, 0.5], tint: [1, 1, 1], on: [], pebOn: [] }, // 封神台：雲海白玉（只上材質）
  s5: { grass: 1400, flowers: 0, pebbles: 1700, rocks: 90, tuft: [0.25, 0.5], tint: [1, 1, 0.9], on: [T.GRASS, T.DIRT], pebOn: [T.PAVING, T.DIRT], rockOn: [T.DIRT, T.PAVING], rockMax: 0.55 },
};

// 把地面三角形整理成可抽樣的清單；被其他（較高的）平面蓋住、或在碰撞物內的點不放東西
function surfaceSampler(world, geo) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, col = geo.attributes.color, mt = geo.attributes.mtype;
  const tris = [], covers = [];
  for (let i = 0; i < pos.count; i += 3) {
    const ny = (nor.getY(i) + nor.getY(i + 1) + nor.getY(i + 2)) / 3; if (ny < 0.8) continue;
    const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i), bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1), cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);
    const area = Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) / 2; if (area < 1e-3) continue;
    const y = Math.max(ay, by, cy), t = mt.getX(i);
    tris.push({ ax, ay, az, bx, by, bz, cx, cy, cz, area, t, y, r: col.getX(i), g: col.getY(i), b: col.getZ(i) });
    covers.push({ minX: Math.min(ax, bx, cx), maxX: Math.max(ax, bx, cx), minZ: Math.min(az, bz, cz), maxZ: Math.max(az, bz, cz), y, t, area });
  }
  // 1 公尺格子：記錄每格最高的「非草地」平面高度（路、廣場、平台）
  const B = world.bounds, W = Math.ceil(B.maxX - B.minX) + 1, H = Math.ceil(B.maxZ - B.minZ) + 1, top = new Float32Array(W * H).fill(-99), topT = new Int8Array(W * H).fill(-1);
  for (const c of covers) {
    if (c.area > 4000) continue; // 整片大地不算遮蓋
    const x0 = Math.max(0, Math.floor(c.minX - B.minX)), x1 = Math.min(W - 1, Math.floor(c.maxX - B.minX)), z0 = Math.max(0, Math.floor(c.minZ - B.minZ)), z1 = Math.min(H - 1, Math.floor(c.maxZ - B.minZ));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = z * W + x; if (c.y > top[k]) { top[k] = c.y; topT[k] = c.t; } }
  }
  const blocked = (x, z, y, t) => {
    if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return true;
    const k = Math.floor(z - B.minZ) * W + Math.floor(x - B.minX); if (top[k] > y + 0.01 && topT[k] !== t) return true;
    for (const b of world.boxes) if (x > b.minX - 0.3 && x < b.maxX + 0.3 && z > b.minZ - 0.3 && z < b.maxZ + 0.3) return true;
    for (const w of world._waterBoxes || []) if (x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ) return true;
    return false;
  };
  const pick = (types, rand) => {
    const list = tris.filter((t) => types.includes(t.t) && t.y < 3), tot = list.reduce((s, t) => s + t.area, 0); if (!list.length) return null;
    const cum = []; let s = 0; for (const t of list) { s += t.area; cum.push(s); }
    return () => {
      for (let tries = 0; tries < 8; tries++) {
        const q = rand() * tot; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < q) lo = m + 1; else hi = m; }
        const tr = list[lo]; let a = rand(), b = rand(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
        const x = tr.ax + (tr.bx - tr.ax) * a + (tr.cx - tr.ax) * b, z = tr.az + (tr.bz - tr.az) * a + (tr.cz - tr.az) * b, y = tr.ay + (tr.by - tr.ay) * a + (tr.cy - tr.ay) * b;
        if (!blocked(x, z, y, tr.t)) return { x, y, z, tr };
      }
      return null;
    };
  };
  return { pick };
}

function waterBoxes(world) {
  const out = []; world.root.traverse((o) => {
    if (!o.isMesh || o === world.mesh || !o.material || !o.material.transparent || o.isInstancedMesh) return;
    const b = new THREE.Box3().setFromObject(o); if (b.max.y - b.min.y > 1 || b.max.y > 0.6) return; out.push({ minX: b.min.x - 0.6, maxX: b.max.x + 0.6, minZ: b.min.z - 0.6, maxZ: b.max.z + 0.6 });
  });
  return out;
}

export function enhanceWorld(world, { density = 1, material = null } = {}) {
  const terrainMaterial = material || terrainMaterialBase; // 高畫質傳入 PBR 材質（TerrainPBR.js）
  const theme = THEMES[world.id]; if (!theme || !world.mesh || world._enhanced || density <= 0) return; world._enhanced = true;
  world.root.updateMatrixWorld(true);
  // 1) 主地圖網格
  tagGeometry(world.mesh.geometry); const old = world.mesh.material; world.mesh.material = terrainMaterial(); if (old && old.dispose) old.dispose();
  // 2) 樹木等實例化網格（頂點色）
  world.root.traverse((o) => { if (o.isInstancedMesh && o.material && o.material.vertexColors && o.geometry.attributes.color && o.geometry.attributes.normal) { tagGeometry(o.geometry, true); const m = o.material; o.material = terrainMaterial(); m.dispose(); } });
  // 3) 散佈細節
  world._waterBoxes = waterBoxes(world);
  const S = surfaceSampler(world, world.mesh.geometry), rand = (() => { let s = 12345 + world.id.charCodeAt(1) * 777; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const k = density, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), C = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const place = (mesh, count, sampler, fn) => {
    let n = 0; for (let i = 0; i < count; i++) { const p = sampler(); if (!p) continue; fn(p, i); mesh.setMatrixAt(n, M); if (mesh.instanceColor || mesh._wantColor) mesh.setColorAt(n, C); n++; }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.frustumCulled = false; world.root.add(mesh); return n;
  };
  const grassS = S.pick(theme.on, rand);
  if (grassS && theme.grass) {
    const N = Math.round(theme.grass * k), mat = swayMaterial(), im = new THREE.InstancedMesh(tuftGeometry(), mat, N); im._wantColor = true;
    place(im, N, grassS, (p) => {
      const s = theme.tuft[0] + rand() * (theme.tuft[1] - theme.tuft[0]); Q.setFromAxisAngle(up, rand() * Math.PI * 2); V.set(p.x, p.y, p.z); Sc.set(s * (0.8 + rand() * 0.5), s, s * (0.8 + rand() * 0.5)); M.compose(V, Q, Sc);
      const v = 0.75 + rand() * 0.5; C.setRGB(p.tr.r * theme.tint[0] * v * 1.7, p.tr.g * theme.tint[1] * v * 1.7, p.tr.b * theme.tint[2] * v * 1.5); // 跟著底下地面的顏色
    });
    im.onBeforeRender = () => { mat.userData.u.uTime.value = performance.now() / 1000; };
  }
  if (theme.flowers && grassS) {
    const N = Math.round(theme.flowers * k), geo = new THREE.IcosahedronGeometry(0.07, 0); geo.translate(0, 0.32, 0);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ emissive: 0x222222 }), N); im._wantColor = true;
    place(im, N, grassS, (p) => { Q.identity(); V.set(p.x, p.y, p.z); const s = 0.8 + rand() * 0.8; Sc.set(s, s, s); M.compose(V, Q, Sc); C.set(theme.flowerCols[Math.floor(rand() * theme.flowerCols.length)]); });
  }
  const pebS = S.pick(theme.pebOn, rand);
  if (pebS) {
    const rockGeo = (det) => { const g = new THREE.DodecahedronGeometry(1, det); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + ((Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 43758.5) % 1 + 1) % 1 * 0.35; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.7, p.getZ(i) * f); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(p.count * 3).fill(1), 3)); g.setAttribute('mtype', new THREE.Float32BufferAttribute(new Array(p.count).fill(T.ROCK), 1)); return g; };
    const mk = (count, geo, sMin, sMax, sink, sampler) => {
      const N = Math.round(count * k); if (!N || !sampler) return; const im = new THREE.InstancedMesh(geo, terrainMaterial(), N); im._wantColor = true;
      place(im, N, sampler, (p) => { const s = sMin + Math.pow(rand(), 2.2) * (sMax - sMin); Q.setFromEuler(new THREE.Euler(rand() * 0.6, rand() * 6.28, rand() * 0.6)); V.set(p.x, p.y - s * sink, p.z); Sc.set(s * (0.8 + rand() * 0.6), s, s * (0.8 + rand() * 0.6)); M.compose(V, Q, Sc); const g = 0.5 + rand() * 0.25; C.setRGB(g * 1.02, g, g * 0.95).lerp(new THREE.Color(p.tr.r, p.tr.g, p.tr.b), 0.35); });
    };
    mk(theme.pebbles, rockGeo(0), 0.06, 0.22, 0.25, pebS);
    mk(theme.rocks, rockGeo(1), 0.35, theme.rockMax || 1.1, 0.35, S.pick(theme.rockOn || [T.GRASS], rand)); // 大石塊只放草地（不擋路）
  }
}
