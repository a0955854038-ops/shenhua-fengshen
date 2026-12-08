// 自然高度地形：可走區域保持平坦（角色、碰撞邏輯不變），區域外逐漸隆起成丘陵與遠山；溪流處下切成河床。
// 地表材質：五層 PBR（草地、泥土路、林地落葉、岩壁、河岸泥）由「混合圖」決定比例，岩壁另依坡度與高度自動出現。
import * as THREE from 'three';
import { PBR_SETS, hasPH, loadManifest, phExt } from '../../render/Materials.js';
import { painters } from '../Terrain.js';

const LAYERS = ['grass', 'dirt', 'forestFloor', 'rockyTerrain', 'mud'];
let SIZE = 512;

// ---- 可拼接的值雜訊（地形高度用）----
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z, o = 5) { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += vnoise(x, z) * a; t += a; a *= 0.5; x *= 2.03; z *= 2.03; } return s / t; }
function ridged(x, z, o = 5) { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += (1 - Math.abs(vnoise(x, z) * 2 - 1)) * a; t += a; a *= 0.5; x *= 2.1; z *= 2.1; } return s / t; }

// ---- 把各層貼圖打包成貼圖陣列（同尺寸）----
function arraysFor(names, onUpdate) {
  const n = names.length, alb = new Uint8Array(SIZE * SIZE * 4 * n), nor = new Uint8Array(SIZE * SIZE * 4 * n), rou = new Uint8Array(SIZE * SIZE * 4 * n);
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, SIZE, SIZE, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const P = painters();
  // 先填程序化替代圖
  names.forEach((name, L) => {
    const S = PBR_SETS[name], f = P[S.fb], tint = new THREE.Color(S.tint), base = L * SIZE * SIZE * 4, H = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const c = f(x / SIZE, y / SIZE), i = y * SIZE + x, o = base + i * 4; H[i] = (c[0] + c[1] + c[2]) / 3; const sr = tint.clone().convertLinearToSRGB(); alb[o] = Math.min(255, c[0] * 2 * sr.r * 255); alb[o + 1] = Math.min(255, c[1] * 2 * sr.g * 255); alb[o + 2] = Math.min(255, c[2] * 2 * sr.b * 255); alb[o + 3] = 255; }
    const at = (x, y) => H[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const dx = (at(x + 1, y) - at(x - 1, y)) * 4, dy = (at(x, y + 1) - at(x, y - 1)) * 4, l = Math.hypot(dx, dy, 1), o = base + (y * SIZE + x) * 4; nor[o] = (-dx / l * 0.5 + 0.5) * 255; nor[o + 1] = (dy / l * 0.5 + 0.5) * 255; nor[o + 2] = (1 / l * 0.5 + 0.5) * 255; nor[o + 3] = 255; const rr = (S.rough + (0.5 - H[y * SIZE + x]) * 0.3) * 255; rou[o] = rou[o + 1] = rou[o + 2] = Math.max(0, Math.min(255, rr)); rou[o + 3] = 255; }
  });
  const T = { alb: mk(alb, true), nor: mk(nor), rou: mk(rou) };
  // 有 Poly Haven 貼圖就換上（非同步）
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const cx = cv.getContext('2d', { willReadFrequently: true });
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  (async () => {
    await loadManifest(); let changed = false;
    for (let L = 0; L < n; L++) {
      const S = PBR_SETS[names[L]]; if (!S.ph || !hasPH(S.ph)) continue;
      for (const [map, arr] of [['Diffuse', alb], ['nor_gl', nor], ['Rough', rou]]) {
        const im = await loadImg(`assets/ph/textures/${S.ph}/${S.ph}_${map}_1k.${phExt()}`); if (!im) continue;
        cx.drawImage(im, 0, 0, SIZE, SIZE); arr.set(cx.getImageData(0, 0, SIZE, SIZE).data, L * SIZE * SIZE * 4); changed = true;
      }
    }
    if (changed) { T.alb.needsUpdate = T.nor.needsUpdate = T.rou.needsUpdate = true; onUpdate && onUpdate(); }
  })();
  return T;
}

export class HeightTerrain {
  // play：可走範圍 {minX,maxX,minZ,maxZ}；stream：{z, half}；splatPaint(ctx, toPx)：畫路徑等
  constructor(root, { play, center = [0, -58], size = 1000, seg = 220, stream, splatPaint, quality = 'medium' }) {
    SIZE = quality === 'high' ? 512 : 256; if (quality === 'low') seg = 140;
    this.play = play; this.stream = stream; this.center = center; this.size = size;
    const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2); g.translate(center[0], 0, center[1]);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, this.heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals(); this.geo = g;
    // 混合圖：涵蓋可走範圍外擴 60 公尺
    const R = this.splatRect = { minX: play.minX - 60, minZ: play.minZ - 60, w: play.maxX - play.minX + 120, d: play.maxZ - play.minZ + 120 };
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * R.d / R.w); const ctx = cv.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    const toPx = (x, z) => [(x - R.minX) / R.w * cv.width, (z - R.minZ) / R.d * cv.height], sc = cv.width / R.w;
    splatPaint && splatPaint(ctx, toPx, sc);
    this.splatTex = new THREE.CanvasTexture(cv); this.splatTex.flipY = false; this.splatTex.wrapS = this.splatTex.wrapT = THREE.ClampToEdgeWrapping; this.splatTex.colorSpace = THREE.NoColorSpace;
    const layers = arraysFor(LAYERS, () => { this.mat.needsUpdate = true; this.bedMat.needsUpdate = true; });
    const makeMat = (cut) => { const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    const scales = LAYERS.map((n) => 1 / PBR_SETS[n].scale);
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tAlb: { value: layers.alb }, tNor: { value: layers.nor }, tRou: { value: layers.rou }, tSplat: { value: this.splatTex }, uRect: { value: new THREE.Vector4(R.minX, R.minZ, R.w, R.d) }, uScale: { value: scales }, uCut: { value: new THREE.Vector4(stream ? stream.z : 0, stream ? stream.half + 1.6 : 0, play.minX - 30, play.maxX + 30) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW; varying vec3 vTN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW = (modelMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform highp sampler2DArray tAlb; uniform highp sampler2DArray tNor; uniform highp sampler2DArray tRou; uniform sampler2D tSplat; uniform vec4 uRect; uniform float uScale[5]; uniform vec4 uCut;
        varying vec3 vTW; varying vec3 vTN;
        float tW[5]; vec3 tNorm; float tRough;`)
        .replace('#include <map_fragment>', `
        ${cut ? 'if (abs(vTW.z - uCut.x) < uCut.y && vTW.x > uCut.z && vTW.x < uCut.w) discard;' : ''}
        {
          vec2 suv = (vTW.xz - uRect.xy) / uRect.zw; vec4 sp = texture2D(tSplat, suv);
          float inside = step(0.0, suv.x) * step(suv.x, 1.0) * step(0.0, suv.y) * step(suv.y, 1.0); sp *= inside;
          float slope = 1.0 - clamp(vTN.y, 0.0, 1.0); float rock = clamp(smoothstep(0.18, 0.42, slope) + smoothstep(18.0, 45.0, vTW.y) * 0.6, 0.0, 1.0);
          float forestOut = (1.0 - inside) * 0.65 * smoothstep(1.0, 6.0, vTW.y);
          float mud = (1.0 - smoothstep(uCut.y - 1.4, uCut.y + 1.6, abs(vTW.z - uCut.x))) * step(uCut.z, vTW.x) * step(vTW.x, uCut.w) * step(0.01, uCut.y);
          tW[1] = sp.r; tW[2] = max(sp.g, forestOut); tW[4] = mud; tW[3] = max(sp.b, rock);
          float rest = 1.0; tW[3] = min(tW[3], rest); rest -= tW[3]; tW[1] = min(tW[1], rest); rest -= tW[1]; tW[4] = min(tW[4], rest); rest -= tW[4]; tW[2] = min(tW[2], rest); rest -= tW[2]; tW[0] = rest;
          vec3 alb = vec3(0.0); vec3 nn = vec3(0.0); float rr = 0.0;
          for (int i = 0; i < 5; i++) { if (tW[i] > 0.01) { vec2 uv = vTW.xz * uScale[i]; if (i == 3) { uv = (abs(vTN.x) > abs(vTN.z) ? vTW.zy : vTW.xy) * uScale[i]; uv = mix(uv, vTW.xz * uScale[i], vTN.y * vTN.y); }
            alb += texture(tAlb, vec3(uv, float(i))).rgb * tW[i]; nn += (texture(tNor, vec3(uv, float(i))).xyz * 2.0 - 1.0) * tW[i]; rr += texture(tRou, vec3(uv, float(i))).r * tW[i]; } }
          float macro = texture(tAlb, vec3(vTW.xz / 61.0, 1.0)).g; alb *= mix(0.82, 1.12, macro);
          diffuseColor.rgb *= alb; tNorm = nn; tRough = rr;
        }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(tRough, 0.05, 1.0);')
        .replace('#include <normal_fragment_maps>', `{ vec3 Nw = normalize(vTN + vec3(tNorm.x, 0.0, -tNorm.y) * 0.9); normal = normalize((viewMatrix * vec4(Nw, 0.0)).xyz); }`);
    };
    mat.customProgramCacheKey = () => 'height-terrain-v2' + (cut ? 'c' : ''); return mat; };
    this.mat = makeMat(!!stream); this.bedMat = makeMat(false);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.receiveShadow = true; this.mesh.userData.static = true; this.mesh.name = 'hd:terrain'; root.add(this.mesh);
    // 河床：高解析度長條（主地形在這一帶挖空）
    if (stream) {
      const L = play.maxX - play.minX + 60, W = (stream.half + 1.6) * 2 + 0.4, bg = new THREE.PlaneGeometry(L, W, Math.round(L / 1.2), 24).rotateX(-Math.PI / 2); bg.translate((play.minX + play.maxX) / 2, 0, stream.z);
      const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), dz = Math.abs(z - stream.z); const t = THREE.MathUtils.smoothstep(dz, stream.half * 0.25, stream.half + 1.4); bp.setY(i, -1.0 * (1 - t) + (fbm(x * 0.4, z * 0.4) - 0.5) * 0.18 * (1 - t)); }
      bg.computeVertexNormals(); this.bed = new THREE.Mesh(bg, this.bedMat); this.bed.receiveShadow = true; this.bed.userData.static = true; root.add(this.bed);
    }
  }
  // 可走區外的距離（公尺）
  outside(x, z) { const P = this.play, dx = Math.max(P.minX - x, 0, x - P.maxX), dz = Math.max(P.minZ - z, 0, z - P.maxZ); return Math.hypot(dx, dz); }
  heightAt(x, z) {
    const d = this.outside(x, z);
    let h = 0;
    if (d > 0) {
      const k = THREE.MathUtils.smoothstep(d, 2, 70), far = THREE.MathUtils.smoothstep(d, 60, 320);
      h = k * (fbm(x * 0.018, z * 0.018) * 22 + 2) + far * (ridged(x * 0.006 + 3, z * 0.006 - 1) * 150 + fbm(x * 0.03, z * 0.03) * 20);
    }
    return h;
  }
}
