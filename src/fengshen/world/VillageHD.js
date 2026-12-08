// 第一關「妖亂村口」正式美術版：版面、碰撞、出生點與舊版（AncientVillage）完全相同，劇情與關卡邏輯不必修改；
// 所有暫時用的方塊、圓錐都換成正式模型：高度地形、PBR 材質、中式建築（曲面屋頂、斗拱、格扇窗）、
// 拱橋、牌樓、石燈籠、松林與竹林（LOD＋實例化）、岩石、草叢野花、流動溪水。
import * as THREE from 'three';
import { BOUNDS, SPAWN, STREAM, BRIDGE, BRIDGES, ALTAR, POND, BAMBOO } from './AncientVillage.js';
import { Builder, cylGeo, latheGeo, boxGeo } from './hd/Geo.js';
import * as Arch from './hd/ChineseArch.js';
import { HeightTerrain } from './hd/HeightTerrain.js';
import { InstancedLOD, natureMats, pineGeometry, bambooGeometry, rockGeometry, tuftGeometry, WIND } from './hd/Nature.js';
import { PRESETS } from '../render/ArtConfig.js';
import { loadManifest } from '../render/Materials.js';
import { loadPH } from './hd/PHModels.js';

const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export class VillageHD {
  constructor(scene, { quality = 'medium' } = {}) {
    this.scene = scene; this.boxes = []; this.root = new THREE.Group(); scene.add(this.root);
    this.id = 's1'; this.spawn = SPAWN; this.bounds = BOUNDS; this.renderProfile = 'hd'; this.cameraFar = 1400;
    this.Q = PRESETS[quality] || PRESETS.medium; this.lods = []; this.t = 0;
    scene.background = null; // 天空由渲染管線提供
    const B = new Builder();
    this.terrain = new HeightTerrain(this.root, { play: BOUNDS, stream: STREAM, quality, splatPaint: (c, P, s) => this.paintSplat(c, P, s) });
    this.layout(B);
    this.meshes = B.build(this.root);
    this.water();
    this.vegetation();
    this.upgradePH(); // 有 Poly Haven 模型就加上（岩石、灌木、蕨類、雜草、松樹苗、木桶、竹籃、燈籠、板凳等）
  }
  // ---- 地表混合圖：R 泥土路、G 林地落葉、B 岩石、A 河岸泥 ----
  paintSplat(ctx, P, s) {
    const rect = (x, z, w, d, col, blur = 1.2) => { ctx.filter = `blur(${blur * s}px)`; ctx.fillStyle = col; const [a, b] = P(x - w / 2, z - d / 2); ctx.fillRect(a, b, w * s, d * s); };
    const circ = (x, z, r, col, blur = 1.5) => { ctx.filter = `blur(${blur * s}px)`; ctx.fillStyle = col; const [a, b] = P(x, z); ctx.beginPath(); ctx.arc(a, b, r * s, 0, Math.PI * 2); ctx.fill(); };
    ctx.globalCompositeOperation = 'lighter';
    // 林地：村外圍、竹林
    const r = rngOf(5); for (let i = 0; i < 260; i++) { const x = BOUNDS.minX + r() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + r() * (BOUNDS.maxZ - BOUNDS.minZ); if (Math.abs(x) < 26 && z > -100) continue; circ(x, z, 3 + r() * 6, 'rgba(0,90,0,0.55)', 3); }
    rect((BAMBOO.minX + BAMBOO.maxX) / 2, (BAMBOO.minZ + BAMBOO.maxZ) / 2, BAMBOO.maxX - BAMBOO.minX, BAMBOO.maxZ - BAMBOO.minZ, 'rgba(0,150,0,0.8)', 4);
    // 道路（邊緣自然）
    const road = 'rgba(255,0,0,0.95)';
    rect(0, 22, 5.2, 70, road); rect(0, -34, 5.2, 26, road); rect(-52, 0, 3.2, 46, road); rect(-41, 30, 22, 3.2, road); rect(28, -6, 18, 3.2, road);
    for (const sx of [-1, 1]) rect(sx * 19, -88, 4.2, 20, road); rect(0, -99, 42, 4.2, road); rect(0, -110, 5.2, 18, road);
    for (let i = 0; i < 120; i++) { const z = 50 - r() * 90, x = (r() - 0.5) * 9; circ(x, z, 0.6 + r() * 1.4, 'rgba(160,0,0,0.5)', 0.8); } // 路邊踩踏痕跡
    // 村屋、廣場、神殿周圍的踩踏泥土
    circ(0, -52, 22, 'rgba(120,0,0,0.6)', 3); rect(0, -78, 34, 20, 'rgba(140,0,0,0.6)', 3);
    // 岩石點綴：祭壇後山
    circ(0, -170, 14, 'rgba(0,0,200,0.6)', 5);
    ctx.filter = 'none';
  }

  collide(x, z, w, d, pad = 0.2) { this.boxes.push({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad }); }

  // ---- 建築與擺設（座標、碰撞與舊版相同）----
  layout(B) {
    // 溪流：只能走三座橋
    { const xs = [...BRIDGES].sort((a, b) => a - b); let from = -999; for (const bx of xs) { this.boxes.push({ minX: from, maxX: bx - BRIDGE.half, minZ: STREAM.z - STREAM.half, maxZ: STREAM.z + STREAM.half }); from = bx + BRIDGE.half; } this.boxes.push({ minX: from, maxX: 999, minZ: STREAM.z - STREAM.half, maxZ: STREAM.z + STREAM.half }); }
    for (const bx of [-52, 52]) Arch.woodBridge(B, bx, STREAM.z, STREAM.half * 2 + 1.4, BRIDGE.half);
    Arch.stoneBridge(B, 0, STREAM.z, STREAM.half * 2 + 1.6, BRIDGE.half);
    // 溪岸石塊（護岸）
    { const r = rngOf(11); for (let x = BOUNDS.minX - 20; x < BOUNDS.maxX + 20; x += 1.6) for (const s of [-1, 1]) { if (BRIDGES.some((b) => Math.abs(x - b) < BRIDGE.half + 1)) continue; const sz = 0.35 + r() * 0.45; B.add('stoneWall', rockGeometry(Math.floor(r() * 1e6), 1), x + r() * 0.8, -0.25, STREAM.z + s * (STREAM.half + 0.35 + r() * 0.5), r() * 6, 0, 0, sz * 1.4, sz, sz); } }
    // 村屋
    const houses = [[-11, 40, 0], [11, 38, Math.PI], [-12, 26, 0], [12, 22, Math.PI], [-11, 9, 0], [12, 6, Math.PI], [-20, 32, 0.2], [21, 15, Math.PI - 0.2]];
    houses.forEach(([x, z, ry], i) => {
      const w = 7 + (i % 2) * 1.5, d = 5.5; // 與舊版相同：正面（門）在局部 +z
      Arch.house(B, x, z, ry, w, d, { wallMat: i % 3 === 2 ? 'plasterOld' : 'plaster' });
      const c = Math.cos(ry), s = Math.sin(ry), aw = Math.abs(w * c) + Math.abs(d * s), ad = Math.abs(w * s) + Math.abs(d * c); this.collide(x, z, aw, ad);
    });
    // 村口牌坊、籬笆、水缸
    Arch.paifang(B, 0, 46, 0.7, '8a3a2a'); this.gateCollide(0, 46, 0.7);
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const z = 44 - i * 2.4; B.box('woodDark', 0.14, 1.15, 0.14, s * 5.5, 0, z + 1.1); } B.box('wood', 0.08, 0.08, 14.4, s * 5.5, 0.85, 44 - 6); B.box('wood', 0.08, 0.08, 14.4, s * 5.5, 0.45, 44 - 6); for (let i = 0; i < 48; i++) B.add('bamboo', cylGeo(0.035, 0.035, 1.0, 5), s * 5.5 + (i % 2) * 0.05, 0.5, 44.6 - i * 0.3); }
    for (const [x, z] of [[-6, 30], [6.5, 16], [-6.5, 4]]) { Arch.waterJar(B, x, z, 1.15); this.collide(x, z, 1.4, 1.4); }
    // 橋後牌樓
    Arch.paifang(B, 0, -30, 1, 'a8302a'); this.gateCollide(0, -30, 1);
    // 神殿前廣場
    { const g = new THREE.CircleGeometry(19, 48).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 38, uv.getY(i) * 38); B.add('paving', g, 0, 0.06, -52); }
    B.add('stoneBlock', latheGeo([[18.6, 0], [19.6, 0], [19.6, 0.16], [18.6, 0.16]], 72), 0, 0, -52); // 廣場石緣
    Arch.censer(B, 0, -52); this.collide(0, -52, 2.8, 2.8);
    for (const [x, z] of [[-10, -40], [10, -40], [-14, -52], [14, -52], [-10, -64], [10, -64]]) { Arch.stoneLantern(B, x, z); this.collide(x, z, 1.2, 1.2); }
    // 神殿
    const tz = -78; Arch.temple(B, 0, tz); this.collide(0, tz, 30, 16);
    for (const s of [-1, 1]) { Arch.wall(B, s * 22, -56, 26, 2.2, Math.PI / 2); this.collide(s * 22, -56, 1, 26); }
    // 西側竹林小神祠
    B.box('stoneBlock', 6, 0.5, 5, -52, 0, -2);
    B.box('lacquer', 4.4, 3, 0.25, -52, 0.5, -4.6); for (const s of [-1, 1]) B.box('lacquer', 0.25, 3, 3.2, -52 + s * 2.1, 0.5, -3.1);
    for (const [cx, cz] of [[-54.2, -1.4], [-49.8, -1.4]]) Arch.column(B, cx, cz, 3, { y: 0.5, r: 0.18 });
    B.box('gold', 1.2, 0.8, 0.12, -52, 2.6, -1.3);
    Arch.hipRoof(B, { W: 6.4, D: 5.6, H: 1.5, x: -52, y: 3.6, z: -2.8, lift: 0.45, ridgeK: 0.8 });
    this.collide(-52, -2.5, 6, 5);
    for (const [x, z] of [[-48, 4], [-56, 4]]) { Arch.stoneLantern(B, x, z); this.collide(x, z, 1.2, 1.2); }
    // 東側荷花池
    B.add('stoneBlock', latheGeo([[POND.r - 0.2, 0], [POND.r + 1.2, 0], [POND.r + 1.2, 0.22], [POND.r + 0.4, 0.26], [POND.r - 0.2, 0.18]], 64), POND.x, 0, POND.z);
    { const r = rngOf(3); for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, rr = 4 + r() * (POND.r - 5), x = POND.x + Math.cos(a) * rr, z = POND.z + Math.sin(a) * rr; B.add('lotusLeaf', new THREE.CircleGeometry(0.6 + r() * 0.4, 12, 0.3, Math.PI * 2 - 0.3).rotateX(-Math.PI / 2), x, 0.14, z, r() * 6); if (i % 4 === 0) B.add('lotusFlower', latheGeo([[0, 0], [0.18, 0.08], [0.22, 0.2], [0.12, 0.32], [0, 0.3]], 8), x, 0.14, z); } }
    Arch.pavilion(B, POND.x, POND.z);
    for (let i = 0; i < 4; i++) { const x = POND.x - POND.r - 1 + i * 3.2, z = POND.z + (i % 2 ? 1.2 : -1.2), ry = (i % 2 ? 1 : -1) * 0.4; B.box('stoneBlock', 3.6, 0.3, 1.6, x, 0.12, z, ry); for (const s of [-1, 1]) B.add('stoneBlock', boxGeo(3.6, 0.5, 0.12), x - Math.sin(ry) * s * 0.75, 0.66, z + Math.cos(ry) * s * 0.75 * 0 + s * 0.75, ry); }
    // 神殿後山道、第二牌樓、天壇
    for (let i = 0; i < 8; i++) B.box('stoneBlock', 7, 0.18, 1.2, 0, 0, -103 - i * 1.8);
    Arch.paifang(B, 0, -104, 0.9, '6a2a6a'); this.gateCollide(0, -104, 0.9);
    this.altar(B);
  }
  gateCollide(x, z, k) { for (const px of [-6, -2, 2, 6]) this.collide(x + px * k, z, 1.1 * k, 1.1 * k, 0.1); }
  altar(B) {
    const A = ALTAR;
    B.add('stoneBlock', latheGeo([[0, 0], [A.r + 1.2, 0], [A.r, 0.6], [0, 0.6]], 72), A.x, 0, A.z);
    B.add('paving', (() => { const g = new THREE.CircleGeometry(A.r - 1, 64).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * A.r * 2, uv.getY(i) * A.r * 2); return g; })(), A.x, 0.62, A.z);
    // 欄杆：望柱＋欄板（前方留入口）
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; if (Math.sin(a) > 0.96) continue; const x = A.x + Math.cos(a) * (A.r - 0.3), z = A.z + Math.sin(a) * (A.r - 0.3); B.add('stoneBlock', latheGeo([[0, 0], [0.16, 0], [0.14, 0.9], [0.2, 1.0], [0.1, 1.2], [0, 1.25]], 8), x, 0.6, z); const a2 = (i + 0.5) / 48 * Math.PI * 2; if (Math.sin(a2) > 0.94) continue; B.add('stoneBlock', boxGeo(0.12, 0.6, (A.r - 0.3) * Math.PI * 2 / 48 - 0.3), A.x + Math.cos(a2) * (A.r - 0.3), 0.6 + 0.4, A.z + Math.sin(a2) * (A.r - 0.3), -a2); }
    // 四根龍柱：朱漆柱身＋金色纏帶＋雲紋柱頭＋頂上燈火
    for (const [dx, dz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      const x = A.x + dx, z = A.z + dz; Arch.column(B, x, z, 10, { y: 0.6, r: 0.8 });
      for (let k = 0; k < 7; k++) { const t = new THREE.TorusGeometry(0.86, 0.11, 6, 20); t.rotateX(Math.PI / 2); t.rotateZ(0.35); B.add('gold', t, x, 1.8 + k * 1.25, z, k * 0.9); }
      B.add('gold', latheGeo([[0, 0], [1.0, 0], [1.3, 0.3], [1.1, 0.7], [0.6, 0.9], [0, 0.95]], 12), x, 10.6, z);
      B.add('glow', new THREE.IcosahedronGeometry(0.55, 1), x, 12.1, z); this.collide(x, z, 2, 2);
    }
    Arch.censer(B, A.x, A.z - 0.1); B.add('stoneBlock', latheGeo([[0, 0], [4, 0], [3.4, 1.4], [0, 1.4]], 8), A.x, 0.6, A.z);
    this.collide(A.x, A.z, 7, 7);
  }

  // ---- 溪水：法線貼圖流動、反射天空 ----
  water() {
    const S = 128, d = new Uint8Array(S * S * 4); let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const H = new Float32Array(S * S); for (let o = 0; o < 4; o++) { const f = 2 << o; const ph = rnd() * 6.28, ph2 = rnd() * 6.28; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] += (Math.sin((x / S) * f * 6.28 + ph) + Math.sin((y / S) * f * 6.28 + ph2 + x / S * 6.28 * (o % 2))) / (o + 1); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x], l = Math.hypot(dx, dy, 2), o = (y * S + x) * 4; d[o] = (-dx / l * 0.5 + 0.5) * 255; d[o + 1] = (-dy / l * 0.5 + 0.5) * 255; d[o + 2] = (2 / l * 0.5 + 0.5) * 255; d[o + 3] = 255; }
    const nt = new THREE.DataTexture(d, S, S); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.generateMipmaps = true; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.needsUpdate = true; nt.repeat.set(60, 2);
    this.waterTex = nt;
    const m = new THREE.MeshStandardMaterial({ color: 0x1f3a3f, roughness: 0.06, metalness: 0.15, normalMap: nt, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.88 });
    const w = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.maxX - BOUNDS.minX + 60, STREAM.half * 2 + 1.0), m); w.rotation.x = -Math.PI / 2; w.position.set(0, -0.42, STREAM.z); w.receiveShadow = true; w.userData.static = true; this.root.add(w); this.waterMesh = w;
    const pm = m.clone(); pm.normalMap = nt.clone(); pm.normalMap.repeat.set(8, 8); pm.normalMap.needsUpdate = true; pm.color.set(0x2a4a48); this.pondTex = pm.normalMap;
    const pond = new THREE.Mesh(new THREE.CircleGeometry(POND.r, 48), pm); pond.rotation.x = -Math.PI / 2; pond.position.set(POND.x, 0.11, POND.z); pond.receiveShadow = true; this.root.add(pond);
  }

  // ---- 植被：松林、竹林、岩石、草叢、野花 ----
  vegetation() {
    const M = natureMats(), Q = this.Q, rnd = rngOf(7), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const blocked = (x, z) => (Math.abs(x) < 28 && z > -100) || (Math.abs(z - STREAM.z) < STREAM.half + 1.5) ||
      (x > BAMBOO.minX - 2 && x < BAMBOO.maxX + 2 && z > BAMBOO.minZ - 2 && z < BAMBOO.maxZ + 2) ||
      Math.hypot(x - POND.x, z - POND.z) < POND.r + 4 || Math.hypot(x - ALTAR.x, z - ALTAR.z) < ALTAR.r + 5 || (Math.abs(x) < 8 && z < -95) || (Math.abs(z + 99) < 4) || (x > 18 && x < 40 && Math.abs(z + 6) < 3);
    // 松樹（位置與碰撞同舊版）＋ 地圖外圍的遠景樹（無碰撞）
    const pines = []; let tries = 0;
    while (pines.length < 150 && tries++ < 5000) {
      const x = BOUNDS.minX + rnd() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + rnd() * (BOUNDS.maxZ - BOUNDS.minZ); if (blocked(x, z)) continue;
      const s = 0.8 + rnd() * 0.7; q.setFromAxisAngle(up, rnd() * 6.28); pines.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.clone(), new THREE.Vector3(s, s, s)), x, z, r: 4 * s, h: 9 * s, kind: pines.length % 3 });
      this.boxes.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 });
    }
    { const r2 = rngOf(23); for (let i = 0; i < 420; i++) { const a = r2() * Math.PI * 2, rr = 1 + r2(); const x = Math.cos(a) * (95 + r2() * 90), z = -58 + Math.sin(a) * (125 + r2() * 90); if (this.terrain.outside(x, z) < 4) continue; const y = this.terrain.heightAt(x, z); if (y > 60) continue; const s = 0.9 + r2() * 0.9; q.setFromAxisAngle(up, r2() * 6.28); pines.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.3, z), q.clone(), new THREE.Vector3(s, s, s)), x, z, r: 4 * s, h: 9 * s, kind: i % 3 }); } }
    // 三種樹形 × 兩級 LOD
    for (let k = 0; k < 3; k++) {
      const near = pineGeometry(101 + k * 37, 'near'), far = pineGeometry(101 + k * 37, 'far');
      this.lods.push(new InstancedLOD(this.root, [{ dist: Q.lodNear, parts: [[near.trunk, M.bark], [near.leaves, M.leaf]] }, { dist: Q.treeDist, parts: [[far.trunk, M.bark], [far.leaves, M.leaf]], shadow: Q.shadow >= 2048 }], pines.filter((p) => p.kind === k)));
    }
    // 竹林（位置與碰撞同舊版）
    const bam = []; tries = 0; const Bb = BAMBOO;
    while (bam.length < 260 && tries++ < 8000) {
      const cx = Bb.minX + rnd() * (Bb.maxX - Bb.minX), cz = Bb.minZ + rnd() * (Bb.maxZ - Bb.minZ);
      if (Math.abs(cx + 52) < 3 || (Math.abs(cz - 30) < 3 && cx > -52) || Math.hypot(cx + 52, cz + 2) < 7 || Math.abs(cz - STREAM.z) < STREAM.half + 1) continue;
      for (let k = 0; k < 4 && bam.length < 260; k++) { const x = cx + (rnd() - 0.5) * 1.4, z = cz + (rnd() - 0.5) * 1.4, s = 0.75 + rnd() * 0.5; q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (rnd() - 0.5) * 0.12); const q2 = new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.28).multiply(q); bam.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q2, new THREE.Vector3(1, s, 1)), x, z, r: 1.5, h: 7 * s, kind: bam.length % 2 }); }
      this.boxes.push({ minX: cx - 0.7, maxX: cx + 0.7, minZ: cz - 0.7, maxZ: cz + 0.7 });
    }
    for (let k = 0; k < 2; k++) { const near = bambooGeometry(55 + k * 9, 'near'), far = bambooGeometry(55 + k * 9, 'far'); this.lods.push(new InstancedLOD(this.root, [{ dist: Q.lodNear, parts: [[near.trunk, M.bamboo], [near.leaves, M.bamLeaf]] }, { dist: Q.treeDist * 0.7, parts: [[far.trunk, M.bamboo], [far.leaves, M.bamLeaf]], shadow: false }], bam.filter((p) => p.kind === k))); }
    // 岩石：草地與山坡（無碰撞的小石，大石放在可走範圍外或邊緣並加碰撞）
    const rocks = [], r3 = rngOf(31);
    for (let i = 0; i < 160; i++) {
      const x = BOUNDS.minX - 25 + r3() * (BOUNDS.maxX - BOUNDS.minX + 50), z = BOUNDS.minZ - 25 + r3() * (BOUNDS.maxZ - BOUNDS.minZ + 50); const out = this.terrain.outside(x, z);
      if (out < 0.5 && (blocked(x, z) || Math.abs(x) < 30)) continue;
      const s = out > 2 ? 0.8 + r3() * 2.2 : 0.25 + r3() * 0.5, y = this.terrain.heightAt(x, z) - s * 0.25;
      q.setFromEuler(new THREE.Euler(r3() * 0.4, r3() * 6.28, r3() * 0.4)); rocks.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.clone(), new THREE.Vector3(s * (0.9 + r3() * 0.6), s, s * (0.9 + r3() * 0.5))), x, z, r: s * 1.5, h: s, kind: i % 3 });
      if (out < 0.5 && s > 0.6) this.collide(x, z, s * 1.6, s * 1.6, 0);
      (this.rockItems = this.rockItems || []).push({ x, z, y: y + s * 0.25, s });
    }
    this.rockLods = []; for (let k = 0; k < 3; k++) { const g = rockGeometry(700 + k * 13, 2), gl = rockGeometry(700 + k * 13, 1); this.rockLods.push(new InstancedLOD(this.root, [{ dist: 40, parts: [[g, M.rock]] }, { dist: 200, parts: [[gl, M.rock]] }], rocks.filter((p) => p.kind === k))); } this.lods.push(...this.rockLods);
    // 草叢與野花：避開路、建築、水；密度依畫質
    const tufts = [], flowers = [], r4 = rngOf(77), N = Math.round(9000 * Q.density);
    const onRoad = (x, z) => (Math.abs(x) < 3.2 && z > -14 && z < 58) || (Math.abs(x) < 3.2 && z < -20 && z > -48) || (Math.abs(x + 52) < 2 && Math.abs(z) < 23) || (z > 28 && z < 32 && x > -52 && x < -30) || Math.hypot(x, z + 52) < 20 || (Math.abs(x) < 16 && z < -68 && z > -90) || Math.hypot(x - ALTAR.x, z - ALTAR.z) < ALTAR.r + 1.5 || Math.abs(z + 99) < 2.5 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 1.4 || Math.abs(z - STREAM.z) < STREAM.half + 1.6;
    const inBox = (x, z) => this.boxes.some((b) => x > b.minX - 0.2 && x < b.maxX + 0.2 && z > b.minZ - 0.2 && z < b.maxZ + 0.2 && b.maxX - b.minX < 400);
    for (let i = 0; i < N * 3 && tufts.length < N; i++) {
      const x = BOUNDS.minX + r4() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + r4() * (BOUNDS.maxZ - BOUNDS.minZ);
      if (onRoad(x, z) || inBox(x, z)) continue;
      const s = 0.35 + r4() * 0.45; q.setFromAxisAngle(up, r4() * 6.28); const mtx = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.clone(), new THREE.Vector3(s * (0.8 + r4() * 0.5), s, s));
      tufts.push({ matrix: mtx, x, z, r: 0.6, h: s, kind: 0 }); if (r4() < 0.07) flowers.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(x + 0.2, 0.3 * s + 0.12, z), q.clone(), new THREE.Vector3(1, 1, 1)), x, z, r: 0.3, h: 0.4, kind: 0, c: Math.floor(r4() * 4) });
    }
    const tg = tuftGeometry(); this.lods.push(new InstancedLOD(this.root, [{ dist: Q.lodNear * 1.6, parts: [[tg, M.tuft]], shadow: false }], tufts, { shadow: false }));
    const fg = new THREE.IcosahedronGeometry(0.07, 0), cols = [0xf0a0c0, 0xfff2a0, 0xffffff, 0xc8a0f0];
    for (let c = 0; c < 4; c++) { const fm = M.flower.clone(); fm.color.set(cols[c]); this.lods.push(new InstancedLOD(this.root, [{ dist: Q.lodNear, parts: [[fg, fm]], shadow: false }], flowers.filter((f) => f.c === c), { shadow: false })); }
  }

  async upgradePH() {
    const man = await loadManifest(); if (!man || !man.models || !man.models.length || this.disposed) return;
    const has = (id) => man.models.includes(id), Q = this.Q, up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const place = async (id, items, { dist = 60, targetH, targetR } = {}) => {
      if (!has(id) || !items.length) return; const M = await loadPH(id); if (!M || this.disposed) return;
      const k = targetH ? targetH / Math.max(0.01, M.height) : targetR ? targetR / Math.max(0.01, M.radius) : 1;
      const list = items.map((it) => { const s = k * (it.s || 1); q.setFromAxisAngle(up, it.ry ?? Math.random() * 6.28); return { matrix: new THREE.Matrix4().compose(new THREE.Vector3(it.x, (it.y || 0) - M.minY * s, it.z), q.clone(), new THREE.Vector3(s, s, s)), x: it.x, z: it.z, r: Math.max(1, M.radius * s * 2), h: M.height * s }; });
      this.lods.push(new InstancedLOD(this.root, [{ dist, parts: M.parts }], list)); this.lods[this.lods.length - 1].update(0, this.camRef || { position: new THREE.Vector3(), rotation: new THREE.Euler(), projectionMatrix: new THREE.Matrix4(), matrixWorldInverse: new THREE.Matrix4() } /* 尚未有相機時的替身（需含 rotation） */, true);
    };
    const r = rngOf(404), free = (x, z, pad = 0.6) => !this.boxes.some((b) => x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad && b.maxX - b.minX < 400);
    // 岩石：取代程序化岩石（同位置）
    const rockIds = ['rock_07', 'rock_09', 'stone_01', 'rock_moss_set_01', 'rock_moss_set_02'].filter(has);
    if (rockIds.length && this.rockItems) { for (const L of this.rockLods || []) L.dispose(); this.lods = this.lods.filter((L) => !(this.rockLods || []).includes(L)); rockIds.forEach((id, i) => place(id, this.rockItems.filter((_, j) => j % rockIds.length === i).map((it) => ({ x: it.x, z: it.z, y: it.y, s: it.s, ry: r() * 6.28 })), { dist: 220, targetR: 1 })); }
    // 灌木、蕨類、雜草：村屋牆邊、竹林邊、林地
    const shrubs = []; for (let i = 0; i < 500 * Q.density + 80; i++) { const x = BOUNDS.minX + r() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + r() * (BOUNDS.maxZ - BOUNDS.minZ); if (Math.abs(x) < 4.5 && z > -50) continue; if (!free(x, z, 0.4) || Math.abs(z - STREAM.z) < STREAM.half + 1.2 || Math.hypot(x, z + 52) < 19.5 || Math.hypot(x - ALTAR.x, z - ALTAR.z) < ALTAR.r + 1) continue; shrubs.push({ x, z, s: 0.7 + r() * 0.6 }); }
    const plantIds = ['shrub_02', 'shrub_03', 'shrub_04', 'fern_02', 'weed_plant_02', 'nettle_plant', 'dandelion_01'].filter(has);
    plantIds.forEach((id, i) => place(id, shrubs.filter((_, j) => j % plantIds.length === i), { dist: Q.lodNear * 1.4 }));
    // 松樹苗（林下）
    const saps = []; for (let i = 0; i < 120; i++) { const x = BOUNDS.minX + r() * (BOUNDS.maxX - BOUNDS.minX), z = BOUNDS.minZ + r() * (BOUNDS.maxZ - BOUNDS.minZ); if (Math.abs(x) < 28 && z > -100) continue; if (!free(x, z, 1)) continue; saps.push({ x, z, s: 0.8 + r() * 0.8 }); }
    place('pine_sapling_small', saps.filter((_, j) => j % 2 === 0), { dist: Q.lodNear * 1.5 }); place('fir_sapling', saps.filter((_, j) => j % 2 === 1), { dist: Q.lodNear * 1.5 });
    place('tree_stump_01', saps.slice(0, 14).map((s) => ({ ...s, x: s.x + 2, s: 1 })), { dist: 60 }); place('dead_tree_trunk', saps.slice(14, 22).map((s) => ({ ...s, x: s.x - 2.5, s: 1 })), { dist: 80 });
    place('dry_branches_medium_01', saps.slice(22, 50).map((s) => ({ ...s, z: s.z + 1.5 })), { dist: 40 });
    // 村落道具：靠牆擺放（加小碰撞）
    const props = [['wooden_barrels_01', -7.6, 36.5], ['wooden_bucket_01', -6.8, 31.2], ['wicker_basket_01', 7.2, 33.8], ['wooden_crate_01', 7.6, 18.4], ['wooden_crate_01', 8.4, 19.4], ['chinese_stool', -7.2, 22.6], ['chinese_tea_table', -7.6, 21.5], ['chinese_stool', -8.2, 20.4], ['wicker_basket_01', -7.4, 7.2], ['wooden_bucket_01', 7.4, 3.4], ['ceramic_pot', 7.8, 9.2], ['planter_pot_clay', -7.8, 12.8], ['stone_fire_pit', -24, 26], ['wooden_lantern_01', 3.2, 45.2], ['wooden_lantern_01', -3.2, 45.2]];
    for (const [id, x, z] of props) { if (!has(id)) continue; place(id, [{ x, z, ry: r() * 6.28 }], { dist: 70 }); if (id !== 'wooden_lantern_01') this.collide(x, z, 0.9, 0.9, 0); }
  }
  resolve(p, r) {
    p.x = Math.min(BOUNDS.maxX - r, Math.max(BOUNDS.minX + r, p.x)); p.z = Math.min(BOUNDS.maxZ - r, Math.max(BOUNDS.minZ + r, p.z));
    for (const b of this.boxes) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { const l = p.x - b.minX, rr = b.maxX - p.x, t = p.z - b.minZ, bb = b.maxZ - p.z, m = Math.min(l, rr, t, bb); if (m === l) p.x = b.minX - r; else if (m === rr) p.x = b.maxX + r; else if (m === t) p.z = b.minZ - r; else p.z = b.maxZ + r; }
    }
    return p;
  }
  dispose() { this.disposed = true; this.scene.remove(this.root); this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  update(dt, t, camera) {
    WIND.uTime.value = t; this.waterTex.offset.x = t * 0.03; this.waterTex.offset.y = Math.sin(t * 0.2) * 0.02; this.pondTex.offset.set(t * 0.004, t * 0.003);
    if (camera) { this.camRef = camera; for (const L of this.lods) L.update(dt, camera); }
  }
}
