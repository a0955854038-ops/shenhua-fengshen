// 中式古建築程序化模型（取代原本的方塊＋三角柱）：
// 台基、柱礎、圓柱、額枋、斗拱、灰泥牆與石砌牆裙、木門、格扇窗、
// 曲面屋頂（舉折凹曲線＋翼角起翹）、正脊與鴟吻、垂脊、瓦當；牌樓、石燈籠、拱橋、木橋、圍牆、陶缸、香爐、亭子、祭壇。
// 全部以 Builder 依材質合併，UV 以公尺計，配合 PBR 貼圖。
import * as THREE from 'three';
import { boxGeo, cylGeo, latheGeo } from './Geo.js';
import { pbr } from '../../render/Materials.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const prof = (t) => 0.42 * t + 0.58 * t * t; // 舉折：屋簷平緩、靠屋脊變陡

// 一片屋面：eaveA→eaveB 是屋簷線、ridgeA→ridgeB 是屋脊線；lift＝翼角起翹高度
function slopeGeo(eaveA, eaveB, ridgeA, ridgeB, { nu = 14, nv = 8, lift = 0.5, flare = 0.25, thick = 0.14 } = {}) {
  const pos = [], uv = [], idx = [], len = eaveA.distanceTo(eaveB), out = V3(0, 0, 0);
  // 屋面朝外方向（屋簷中點 - 屋脊中點，水平）
  out.copy(eaveA).add(eaveB).multiplyScalar(0.5).sub(V3().copy(ridgeA).add(ridgeB).multiplyScalar(0.5)); out.y = 0; out.normalize();
  const P = V3(), E = V3(), R = V3();
  for (let j = 0; j <= nv; j++) {
    const t = j / nv;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, corner = Math.pow(Math.abs(u * 2 - 1), 5);
      E.lerpVectors(eaveA, eaveB, u); E.y += lift * corner; { const rl = Math.hypot(E.x, E.z) || 1; E.x += E.x / rl * flare * corner; E.z += E.z / rl * flare * corner; }
      R.lerpVectors(ridgeA, ridgeB, u);
      P.lerpVectors(E, R, t); P.y = E.y * (1 - prof(t)) + R.y * prof(t);
      pos.push(P.x, P.y, P.z); uv.push(u * len, t * E.distanceTo(R) * 1.05);
    }
  }
  const W = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  // 確保法線朝上（屋頂外側）
  const n = g.attributes.normal; let up = 0; for (let i = 0; i < n.count; i++) up += n.getY(i); if (up < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t2 = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t2; } g.computeVertexNormals(); }
  // 屋面底面（看得到的椽木）：往下複製一層、法線反向
  const under = g.clone(); under.translate(0, -thick, 0); { const ix = under.index.array; for (let k = 0; k < ix.length; k += 3) { const t2 = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t2; } } under.computeVertexNormals();
  return { top: g, under, eave: [eaveA, eaveB], out };
}

// 屋脊：沿 a→b 的方塊
function beamBetween(B, mat, a, b, w, h) {
  const d = V3().subVectors(b, a), L = d.length(); if (L < 1e-3) return;
  const g = boxGeo(w, h, L); const m = new THREE.Matrix4().lookAt(a, b, V3(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const c = V3().addVectors(a, b).multiplyScalar(0.5); g.applyQuaternion(q); g.translate(c.x, c.y, c.z); B.add(mat, g);
}
// 瓦當：屋簷邊一排圓頭
function eaveTiles(B, a, b, out, lift) {
  const L = a.distanceTo(b), n = Math.max(2, Math.round(L / 0.32)), cap = cylGeo(0.09, 0.09, 0.12, 8);
  for (let i = 0; i <= n; i++) {
    const u = i / n, corner = Math.pow(Math.abs(u * 2 - 1), 5), p = V3().lerpVectors(a, b, u); p.y += lift * corner - 0.02; { const rl = Math.hypot(p.x, p.z) || 1; p.x += p.x / rl * 0.25 * corner; p.z += p.z / rl * 0.25 * corner; } p.addScaledVector(out, 0.02);
    const g = cap.clone(); g.rotateX(Math.PI / 2); const ang = Math.atan2(out.x, out.z); g.rotateY(ang); g.translate(p.x, p.y, p.z); B.add('ridge', g);
  }
}
// 鴟吻（正脊兩端的捲尾裝飾）
function chiwen(B, x, y, z, side, ry = 0) {
  const t = new THREE.TorusGeometry(0.42, 0.13, 6, 10, Math.PI * 1.2); t.rotateZ(side > 0 ? -0.3 : Math.PI + 0.3); t.translate(0, 0.45, 0);
  const base = boxGeo(0.34, 0.5, 0.3); base.translate(0, 0.25, 0);
  for (const g of [t, base]) { g.rotateY(ry); g.translate(x, y, z); B.add('ridge', g); }
}

// 廡殿／歇山屋頂（四面坡）。W、D＝含出簷的外輪廓；H＝屋脊高；ridgeK＝屋脊長度比例（越大越接近歇山）
export function hipRoof(B, { W, D, H, x = 0, y = 0, z = 0, ry = 0, lift = 0.55, ridgeK = 0.55, ornate = true }) {
  const sub = new (B.constructor)(), hw = W / 2, hd = D / 2, Lr = Math.max(0.2, (hw - hd) + hd * ridgeK * 0.6);
  const E = [V3(-hw, 0, hd), V3(hw, 0, hd), V3(hw, 0, -hd), V3(-hw, 0, -hd)], RA = V3(-Lr, H, 0), RB = V3(Lr, H, 0);
  const faces = [[E[0], E[1], RA, RB], [E[2], E[3], RB, RA], [E[1], E[2], RB, RB], [E[3], E[0], RA, RA]];
  for (const [a, b, ra, rb] of faces) {
    const s = slopeGeo(a, b, ra, rb, { lift, nu: a.distanceTo(b) > 6 ? 16 : 10 }); sub.add('roof', s.top); sub.add('woodDark', s.under);
    if (ornate) eaveTiles(sub, a, b, s.out, lift);
    beamBetween(sub, 'woodDark', V3(a.x, -0.1, a.z).addScaledVector(s.out, 0.02), V3(b.x, -0.1, b.z).addScaledVector(s.out, 0.02), 0.08, 0.22); // 封簷板
  }
  // 正脊、垂脊
  beamBetween(sub, 'ridge', V3(-Lr - 0.2, H + 0.12, 0), V3(Lr + 0.2, H + 0.12, 0), 0.34, 0.38);
  for (const [r, e] of [[RA, E[0]], [RB, E[1]], [RB, E[2]], [RA, E[3]]]) { const ee = V3(e.x, e.y + lift + 0.08, e.z); beamBetween(sub, 'ridge', V3(r.x, r.y + 0.1, r.z), ee, 0.22, 0.24); }
  if (ornate) { chiwen(sub, -Lr - 0.15, H + 0.25, 0, -1); chiwen(sub, Lr + 0.15, H + 0.25, 0, 1); }
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, y, z, ry);
}
// 懸山屋頂（兩面坡，民居）：W 沿屋脊方向
export function gableRoof(B, { W, D, H, x = 0, y = 0, z = 0, ry = 0, lift = 0.25, ornate = true, gableMat = 'plaster' }) {
  const sub = new (B.constructor)(), hw = W / 2, hd = D / 2;
  const RA = V3(-hw, H, 0), RB = V3(hw, H, 0);
  for (const [a, b, ra, rb] of [[V3(-hw, 0, hd), V3(hw, 0, hd), RA, RB], [V3(hw, 0, -hd), V3(-hw, 0, -hd), RB, RA]]) {
    const s = slopeGeo(a, b, ra, rb, { lift, nu: 14, nv: 7 }); sub.add('roof', s.top); sub.add('woodDark', s.under);
    if (ornate) eaveTiles(sub, a, b, s.out, lift);
    beamBetween(sub, 'woodDark', V3(a.x, -0.1, a.z), V3(b.x, -0.1, b.z), 0.08, 0.2);
    // 博風板（山牆邊）
    for (const e of [a, b]) beamBetween(sub, 'woodDark', V3(e.x, -0.05 + (Math.abs(e.x) === hw ? lift : 0), e.z), V3(e.x, H - 0.05, 0), 0.1, 0.3);
  }
  beamBetween(sub, 'ridge', V3(-hw - 0.1, H + 0.1, 0), V3(hw + 0.1, H + 0.1, 0), 0.3, 0.32);
  if (ornate) { chiwen(sub, -hw, H + 0.2, 0, -1); chiwen(sub, hw, H + 0.2, 0, 1); }
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, y, z, ry);
}
// 多邊形攢尖頂（亭子）
export function polyRoof(B, { n = 6, R, H, x = 0, y = 0, z = 0, lift = 0.5 }) {
  const sub = new (B.constructor)(), apex = V3(0, H, 0);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, A = V3(Math.cos(a0) * R, 0, Math.sin(a0) * R), Bp = V3(Math.cos(a1) * R, 0, Math.sin(a1) * R);
    const s = slopeGeo(Bp, A, apex, apex, { lift, nu: 8, nv: 7 }); sub.add('roof', s.top); sub.add('woodDark', s.under); eaveTiles(sub, Bp, A, s.out, lift);
    beamBetween(sub, 'ridge', V3(0, H + 0.05, 0), V3(A.x * 1.02, lift + 0.08, A.z * 1.02), 0.18, 0.2);
  }
  const top = latheGeo([[0, 0], [0.28, 0.05], [0.18, 0.35], [0.26, 0.55], [0, 0.95]], 10); top.translate(0, H, 0); sub.add('gold', top);
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, y, z);
}

// 柱子＋柱礎
export function column(B, x, z, h, { r = 0.22, mat = 'lacquer', y = 0 } = {}) {
  B.add('stoneBlock', latheGeo([[0, 0], [r * 1.75, 0], [r * 1.75, 0.12], [r * 1.45, 0.22], [r * 1.15, 0.3], [0, 0.3]], 14), x, y, z);
  B.add(mat, cylGeo(r * 0.92, r, h - 0.3, 16, true), x, y + 0.3 + (h - 0.3) / 2, z);
}
// 斗拱：柱頭上三層木塊
function dougong(B, x, y, z, ry, k = 1) {
  B.box('woodDark', 0.42 * k, 0.16 * k, 0.42 * k, x, y, z, ry);
  B.box('lacquer', 0.9 * k, 0.14 * k, 0.24 * k, x, y + 0.16 * k, z, ry); B.box('lacquer', 0.24 * k, 0.14 * k, 0.9 * k, x, y + 0.16 * k, z, ry);
  B.box('woodDark', 1.3 * k, 0.16 * k, 0.3 * k, x, y + 0.3 * k, z, ry);
}
// 格扇窗：木框＋直櫺
function latticeWindow(B, w, h, cx, cy, cz, ry) {
  const sub = new (B.constructor)();
  sub.box('woodDark', w + 0.16, 0.1, 0.12, 0, -h / 2 - 0.1, 0); sub.box('woodDark', w + 0.16, 0.1, 0.12, 0, h / 2, 0);
  sub.box('woodDark', 0.08, h, 0.12, -w / 2 - 0.04, -h / 2, 0); sub.box('woodDark', 0.08, h, 0.12, w / 2 + 0.04, -h / 2, 0);
  const n = Math.round(w / 0.14); for (let i = 1; i < n; i++) sub.box('lattice', 0.035, h, 0.05, -w / 2 + i * (w / n), -h / 2, 0);
  for (const fy of [-0.33, 0, 0.33]) sub.box('lattice', w, 0.035, 0.05, 0, fy * h - 0.0175, 0);
  sub.box('woodDark', w, h, 0.02, 0, -h / 2, -0.04); // 窗紙後的暗面
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, cx, cy, cz, ry);
}
// 木門（兩扇＋門框＋門釘）
function door(B, w, h, cx, cz, ry, y0 = 0) {
  const sub = new (B.constructor)();
  sub.box('woodDark', w + 0.3, 0.2, 0.2, 0, h, 0); for (const s of [-1, 1]) sub.box('woodDark', 0.15, h, 0.2, s * (w / 2 + 0.075), 0, 0);
  for (const s of [-1, 1]) { sub.box('wood', w / 2 - 0.02, h, 0.08, s * w / 4, 0, 0.02); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) sub.add('gold', new THREE.SphereGeometry(0.03, 6, 4), s * (w / 4 + (c - 1) * 0.16), h * 0.25 + r * h * 0.17, 0.08); }
  sub.box('stoneBlock', w + 0.4, 0.18, 0.4, 0, -0.18, 0.05); // 門檻石
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, cx, y0, cz, ry);
}

// 民居：寬 w（沿正面）、深 d；正面朝 +z（局部座標），ry 旋轉
export function house(B, x, z, ry, w, d, { h = 3.3, wallMat = 'plaster' } = {}) {
  const sub = new (B.constructor)();
  const plat = 0.45; sub.box('stoneBlock', w + 0.9, plat, d + 0.9, 0, 0, 0); // 台基
  sub.box('stoneBlock', 1.6, 0.16, 0.5, 0, 0, d / 2 + 0.7); // 台階
  const cols = Math.max(2, Math.round(w / 2.6)) + 1, xs = Array.from({ length: cols }, (_, i) => -w / 2 + (w * i) / (cols - 1));
  for (const cx of xs) for (const cz of [-d / 2, d / 2]) column(sub, cx, cz, h, { y: plat, mat: 'lacquer' });
  for (const cz of [-d / 2 + d / 3, d / 2 - d / 3]) for (const cx of [-w / 2, w / 2]) column(sub, cx, cz, h, { y: plat });
  // 牆：石砌牆裙＋灰泥牆，退在柱子內側
  const inset = 0.08, wy = plat;
  for (const [ww, dd, px, pz, rr] of [[w, 0.24, 0, d / 2 - inset, 0], [w, 0.24, 0, -d / 2 + inset, 0], [d, 0.24, -w / 2 + inset, 0, Math.PI / 2], [d, 0.24, w / 2 - inset, 0, Math.PI / 2]]) {
    sub.box('stoneWall', ww, 0.75, dd + 0.06, px, wy, pz, rr); sub.box(wallMat, ww, h - 0.75 - 0.35, dd, px, wy + 0.75, pz, rr);
  }
  // 額枋（柱頂橫樑）
  for (const cz of [-d / 2, d / 2]) sub.box('lacquer', w + 0.3, 0.32, 0.3, 0, plat + h - 0.35, cz);
  for (const cx of [-w / 2, w / 2]) sub.box('lacquer', 0.3, 0.32, d + 0.3, cx, plat + h - 0.35, 0);
  sub.box('woodDark', w + 0.2, 0.12, 0.26, 0, plat + h - 0.55, d / 2 - 0.02);
  // 正面：門＋兩側格扇窗；背面小窗
  door(sub, 1.3, 2.2, 0, d / 2 - inset + 0.14, 0, plat);
  for (const lx of [-w / 3, w / 3]) latticeWindow(sub, 1.15, 0.95, lx, plat + 1.95, d / 2 - inset + 0.15, 0);
  latticeWindow(sub, 0.8, 0.6, 0, plat + 2.1, -d / 2 + inset - 0.15, Math.PI);
  // 柱頭斗拱（正面）
  for (const cx of xs) dougong(sub, cx, plat + h - 0.03, d / 2, 0, 0.7);
  gableRoof(sub, { W: w + 1.2, D: d + 2.0, H: 1.9, y: plat + h + 0.1 });
  // 山牆三角（灰泥）
  for (const s of [-1, 1]) { const tri = new THREE.BufferGeometry(); const hw = (d + 0.2) / 2; tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -hw, 0, 0, hw, 0, 1.7, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, hw * 2, 0, hw, 1.7], 2)); tri.computeVertexNormals(); const g2 = tri.clone(); if (s < 0) { const p = g2.attributes.position; g2.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, hw, 0, 0, -hw, 0, 1.7, 0], 3)); g2.computeVertexNormals(); } sub.add(wallMat, g2, s * (w / 2 - inset), plat + h, 0); }
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, 0, z, ry);
}

// 神殿：三層台基、六柱前廊、重簷歇山
export function temple(B, x, z) {
  const sub = new (B.constructor)();
  for (const [w, d, y, mat] of [[30, 16, 0, 'stoneBlock'], [26, 13, 0.8, 'stoneBlock'], [22, 10, 1.6, 'stoneBlock']]) { sub.box(mat, w, 0.8, d, 0, y, 0); sub.box('stoneBlock', w + 0.2, 0.1, d + 0.2, 0, y + 0.75, 0); }
  for (let i = 0; i < 4; i++) sub.box('stoneBlock', 6, 0.4, 1, 0, i * 0.6, 8.5 - i * 0.5); // 前階
  // 欄杆（最上層台基前緣）
  for (let i = -10; i <= 10; i++) { if (Math.abs(i) <= 1) continue; sub.add('stoneBlock', latheGeo([[0, 0], [0.14, 0], [0.12, 0.6], [0.18, 0.7], [0, 0.85]], 8), i, 2.4, 4.9); }
  for (const s of [-1, 1]) sub.box('stoneBlock', 8.6, 0.12, 0.14, s * 6.3, 2.4 + 0.55, 4.9);
  // 殿身
  const y0 = 2.4, h = 6;
  for (let i = 0; i < 6; i++) column(sub, -8.5 + i * 3.4, 3.6, h, { y: y0, r: 0.42 });
  for (const s of [-1, 1]) column(sub, s * 8.5, -3.8, h, { y: y0, r: 0.42 });
  sub.box('plaster', 18, h - 0.5, 0.3, 0, y0, -3.9); for (const s of [-1, 1]) sub.box('plaster', 0.3, h - 0.5, 7.4, s * 8.9, y0, -0.2);
  // 前牆：格扇門六扇
  for (let i = 0; i < 5; i++) { const cx = -6.8 + i * 3.4; if (i === 2) door(sub, 2.4, 3.6, cx, 0.75, 0, y0); else latticeWindow(sub, 2.6, 3.4, cx, y0 + 4.0, 0.7, 0); }
  sub.box('plaster', 18, h - 0.5, 0.25, 0, y0, 0.5);
  sub.box('lacquer', 19, 0.5, 0.5, 0, y0 + h - 0.5, 3.6); sub.box('lacquer', 19, 0.4, 0.4, 0, y0 + h - 1.1, 3.6);
  for (let i = 0; i < 6; i++) { dougong(sub, -8.5 + i * 3.4, y0 + h, 3.6, 0, 1.1); if (i < 5) dougong(sub, -6.8 + i * 3.4, y0 + h, 3.6, 0, 0.9); }
  sub.box('gold', 3.2, 1.4, 0.18, 0, y0 + h - 2.2, 3.85); sub.box('woodDark', 3.5, 1.6, 0.12, 0, y0 + h - 2.3, 3.78);
  hipRoof(sub, { W: 23, D: 12.5, H: 2.6, y: y0 + h + 0.5, lift: 0.8, ridgeK: 0.7 });
  // 上簷
  sub.box('lacquer', 13, 1.6, 6.5, 0, y0 + h + 2.3, -0.2);
  hipRoof(sub, { W: 15.5, D: 8.6, H: 2.6, y: y0 + h + 3.9, lift: 0.75, ridgeK: 0.85 });
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, 0, z);
}

// 牌樓（四柱三間）
export function paifang(B, x, z, k, tint) {
  const sub = new (B.constructor)(), lac = tint ? 'lacquer#' + tint : 'lacquer';
  for (const px of [-6, -2, 2, 6]) {
    const tall = Math.abs(px) === 2, h = (tall ? 9 : 7) * k; column(sub, px * k, 0, h, { r: 0.45 * k, mat: lac });
    for (const s of [-1, 1]) sub.add('stoneBlock', latheGeo([[0, 0], [0.55 * k, 0], [0.55 * k, 0.9 * k], [0.3 * k, 1.1 * k], [0, 1.1 * k]], 10), px * k, 0, s * 0.7 * k); // 抱鼓石
  }
  sub.box(lac, 13 * k, 0.7 * k, 0.8 * k, 0, 5.8 * k, 0); sub.box(lac, 5.2 * k, 0.7 * k, 0.8 * k, 0, 7.8 * k, 0);
  sub.box('woodDark', 13.2 * k, 0.18 * k, 0.9 * k, 0, 6.5 * k, 0);
  sub.box('gold', 2.4 * k, 1.1 * k, 0.15 * k, 0, 6.7 * k, 0.45 * k); sub.box('woodDark', 2.7 * k, 1.3 * k, 0.1 * k, 0, 6.6 * k, 0.41 * k);
  for (const px of [-6, -2, 2, 6]) dougong(sub, px * k, (Math.abs(px) === 2 ? 8.5 : 6.5) * k, 0, 0, 0.9 * k);
  hipRoof(sub, { W: 6.4 * k, D: 2.6 * k, H: 1.1 * k, x: -4 * k, y: 7.0 * k, lift: 0.35 * k, ridgeK: 0.9 });
  hipRoof(sub, { W: 6.4 * k, D: 2.6 * k, H: 1.1 * k, x: 4 * k, y: 7.0 * k, lift: 0.35 * k, ridgeK: 0.9 });
  hipRoof(sub, { W: 6.8 * k, D: 2.8 * k, H: 1.2 * k, y: 9.0 * k, lift: 0.4 * k, ridgeK: 0.9 });
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, 0, z);
}

// 石燈籠：燈室有暖色發光面
export function stoneLantern(B, x, z) {
  B.add('stoneBlock', latheGeo([[0, 0], [0.6, 0], [0.6, 0.15], [0.42, 0.25], [0.2, 0.32], [0.17, 1.15], [0.38, 1.25], [0.45, 1.38], [0, 1.38]], 8), x, 0, z);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.box('stoneBlock', 0.16, 0.62, 0.16, x + Math.cos(a) * 0.36, 1.38, z + Math.sin(a) * 0.36); }
  B.add('glow', boxGeo(0.5, 0.5, 0.5), x, 1.69, z);
  B.add('stoneBlock', new THREE.ConeGeometry(0.85, 0.5, 4).rotateY(Math.PI / 4), x, 2.25, z);
  B.add('stoneBlock', latheGeo([[0, 0], [0.12, 0], [0.16, 0.12], [0.08, 0.3], [0, 0.34]], 8), x, 2.48, z);
}
// 拱形石橋：沿 z 跨過溪流
export function stoneBridge(B, x, zc, len, half) {
  const segs = 14, pos = [], uv = [], idx = [], w = half * 2 + 0.6;
  for (let i = 0; i <= segs; i++) { const t = i / segs, z = zc - len / 2 + t * len, y = Math.sin(t * Math.PI) * 0.6 + 0.35; for (const s of [-1, 1]) { pos.push(x + s * w / 2, y, z); uv.push((s + 1) / 2 * w, t * len); } }
  for (let i = 0; i < segs; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); top.setIndex(idx); top.computeVertexNormals();
  if (top.attributes.normal.getY(0) < 0) { const ix = top.index.array; for (let k = 0; k < ix.length; k += 3) { const t2 = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t2; } top.computeVertexNormals(); }
  B.add('stonePath', top);
  // 橋身側面（拱洞）
  for (const s of [-1, 1]) for (let i = 0; i < segs; i++) { const t = (i + 0.5) / segs, z = zc - len / 2 + t * len, y = Math.sin(t * Math.PI) * 0.6 + 0.35; const archH = Math.max(0, Math.sin(t * Math.PI) * 1.1 - 0.2); B.box('stoneBlock', 0.3, Math.max(0.3, y + 0.9 - archH), len / segs + 0.02, x + s * w / 2, archH - 0.9, z); }
  // 欄杆：望柱（蓮花柱頭）＋欄板
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 6; i++) { const t = i / 6, z = zc - len / 2 + t * len, y = Math.sin(t * Math.PI) * 0.6 + 0.35; B.box('stoneBlock', 0.24, 1.0, 0.24, x + s * (w / 2 - 0.12), y, z); B.add('stoneBlock', latheGeo([[0, 0], [0.16, 0], [0.2, 0.1], [0.12, 0.25], [0, 0.32]], 8), x + s * (w / 2 - 0.12), y + 1.0, z); }
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, z = zc - len / 2 + t * len, y = Math.sin(t * Math.PI) * 0.6 + 0.35; B.box('stoneBlock', 0.12, 0.62, len / 6 - 0.24, x + s * (w / 2 - 0.12), y + 0.12, z); }
  }
}
export function woodBridge(B, x, zc, len, half) {
  const n = Math.round(len / 0.32);
  for (let i = 0; i < n; i++) B.box(i % 3 ? 'wood' : 'woodDark', half * 2, 0.12, 0.28, x, 0.22, zc - len / 2 + (i + 0.5) * (len / n));
  for (const s of [-1, 1]) { B.box('woodDark', 0.2, 0.2, len, x + s * (half - 0.1), 0.06, zc); for (let i = 0; i <= 4; i++) { const z = zc - len / 2 + (i / 4) * len; B.box('woodDark', 0.14, 1.1, 0.14, x + s * (half - 0.1), 0.2, z); } B.box('wood', 0.1, 0.1, len, x + s * (half - 0.1), 1.15, zc); B.box('wood', 0.08, 0.08, len, x + s * (half - 0.1), 0.7, zc); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) B.box('woodDark', 0.2, 1.4, 0.2, x + s * (half - 0.1), -1.2, zc + e * (len / 2 - 0.3)); // 橋墩
}
// 圍牆：石牆基＋灰泥牆身＋瓦頂
export function wall(B, x, z, len, h, ry = 0) {
  const sub = new (B.constructor)();
  sub.box('stoneWall', len, 0.7, 1.1, 0, 0, 0); sub.box('plasterOld', len, h - 0.7, 0.9, 0, 0.7, 0);
  gableRoof(sub, { W: len + 0.3, D: 1.7, H: 0.42, y: h, lift: 0.05, ornate: false });
  for (const [mat, list] of sub.buckets) for (const g of list) B.add(mat, g, x, 0, z, ry);
}
export function waterJar(B, x, z, s = 1) {
  B.add('glaze', latheGeo([[0, 0], [0.45, 0], [0.62, 0.25], [0.7, 0.55], [0.62, 0.85], [0.55, 0.92], [0.6, 0.97], [0.5, 1.0], [0.48, 0.9], [0, 0.9]].map(([r, y]) => [r * s, y * s]), 20), x, 0, z);
  B.add('waterSurface', new THREE.CircleGeometry(0.47 * s, 16).rotateX(-Math.PI / 2), x, 0.82 * s, z);
}
export function censer(B, x, z) { // 香爐（鼎）
  B.add('bronze', latheGeo([[0, 0.5], [0.9, 0.5], [1.25, 0.8], [1.3, 1.25], [1.15, 1.5], [1.35, 1.6], [1.3, 1.7], [1.05, 1.62], [0, 1.6]], 24), x, 0, z);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; B.add('bronze', cylGeo(0.12, 0.18, 0.6, 8), x + Math.cos(a) * 0.75, 0.3, z + Math.sin(a) * 0.75); }
  for (const s of [-1, 1]) { const t = new THREE.TorusGeometry(0.3, 0.07, 6, 12, Math.PI); B.add('bronze', t, x + s * 1.0, 1.65, z, Math.PI / 2); }
  B.add('stoneBlock', cylGeo(1.7, 1.8, 0.35, 8), x, 0.175, z);
}
export function pavilion(B, x, z) { // 湖心亭
  B.add('stoneBlock', cylGeo(3.4, 3.6, 0.5, 6), x, 0.25, z);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; column(B, x + Math.cos(a) * 2.8, z + Math.sin(a) * 2.8, 3, { r: 0.17, y: 0.5 }); }
  for (let i = 0; i < 6; i++) { const a0 = i / 6 * Math.PI * 2, a1 = (i + 1) / 6 * Math.PI * 2; const p0 = [x + Math.cos(a0) * 2.8, z + Math.sin(a0) * 2.8], p1 = [x + Math.cos(a1) * 2.8, z + Math.sin(a1) * 2.8]; const cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); B.add('lacquer', boxGeo(L, 0.25, 0.2), cx, 3.35, cz, -ang); if (i !== 3) B.add('woodDark', boxGeo(L, 0.08, 0.1), cx, 1.05, cz, -ang); }
  polyRoof(B, { n: 6, R: 4.4, H: 2.3, x, y: 3.45, z, lift: 0.6 });
}
export { pbr };
