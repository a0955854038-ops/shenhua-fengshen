// 第二部地圖（第六～十關，程序化場景）：共用路線版型（出發 z≈54 → 三個區域 → z=-121 關門 → (0,-152) 半徑 22 的 Boss 場地），各關換主題。
// s6 金雞嶺（黃昏秋嶺、商軍營寨）　s7 十絕陣（紫黑夜空、陣台、八卦陣心）　s8 九曲黃河陣（黃沙、黃河、九曲牆）
// s9 誅仙陣（血色天空、插滿巨劍、四門）　s10 封神台（雲海、南天門、封神台高塔）
import * as THREE from 'three';
import { WorldBase, colored, rng } from './WorldBase.js';
export { colored, rng };
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const BOUNDS_P2 = { minX: -60, maxX: 60, minZ: -186, maxZ: 62 };
export const SPAWN_P2 = new THREE.Vector3(0, 0, 54);
export const ARENA_P2 = { x: 0, z: -152, r: 22 };
const _c = new THREE.Color();

export class Part2World extends WorldBase {
  constructor(scene, id, T) {
    super(scene, { id, spawn: SPAWN_P2, bounds: BOUNDS_P2 }); this.T = T;
    this.sky = new THREE.Color(T.sky); scene.background = this.sky.clone(); scene.fog = new THREE.Fog(T.fog ?? T.sky, T.fogNear ?? 30, T.fogFar ?? 150);
    this.hemi = new THREE.HemisphereLight(T.hemi[0], T.hemi[1], T.hemi[2] ?? 1.0); this.root.add(this.hemi);
    this.sun = new THREE.DirectionalLight(T.sun[0], T.sun[1]); this.sun.position.set(30, 60, 20); this.root.add(this.sun);
    this.r = rng(T.seed || 7); this.bolts = [];
    this.layout(); this.build(); this.finish(); this.extras();
    if (T.particles) this.particles(T.particles);
  }
  // 共用版型：地面、主路、第三區兩側邊界、關門、Boss 場地與外圍
  layout() {
    const B = BOUNDS_P2, T = this.T, A = ARENA_P2;
    this.add(new THREE.PlaneGeometry(B.maxX - B.minX + 90, B.maxZ - B.minZ + 90).rotateX(-Math.PI / 2), T.ground, 0, 0, (B.maxZ + B.minZ) / 2);
    for (let i = 0; i < 50; i++) this.add(new THREE.CircleGeometry(2 + this.r() * 5, 8).rotateX(-Math.PI / 2), this.r() < 0.5 ? T.ground2 : T.ground, -55 + this.r() * 110, 0.01, 58 - this.r() * 230);
    if (T.path) this.add(new THREE.PlaneGeometry(T.pathW || 5, 182).rotateX(-Math.PI / 2), T.path, 0, 0.02, -30);
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 16 : -200, maxX: s > 0 ? 200 : -16, minZ: -120, maxZ: -62 });
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? 11 : -200, maxX: s > 0 ? 200 : -11, minZ: -128, maxZ: -120 });
    this.add(new THREE.CylinderGeometry(A.r, A.r + 1.2, 0.5, 48), T.arena, A.x, 0.25, A.z);
    this.add(new THREE.RingGeometry(A.r - 1.2, A.r - 0.5, 64).rotateX(-Math.PI / 2), T.arenaRing, A.x, 0.52, A.z);
    for (const s of [-1, 1]) this.boxes.push({ minX: s > 0 ? A.r + 0.5 : -200, maxX: s > 0 ? 200 : -(A.r + 0.5), minZ: -400, maxZ: -128 });
    this.boxes.push({ minX: -200, maxX: 200, minZ: -400, maxZ: A.z - A.r });
  }
  // 牌樓式關門（z=-121），中間通道寬 8
  gate(colPillar, colRoof, colPlaque, h = 8) {
    const gz = -121;
    for (const s of [-1, 1]) { this.box(1.8, h, 1.8, colPillar, s * 5, 0, gz); this.collide(s * 5, gz, 1.8, 1.8); this.box(5, h * 0.7, 1.6, colPillar, s * 8.5, 0, gz); this.collide(s * 8.5, gz, 5, 1.6); }
    this.box(13, 1, 2.2, colPillar, 0, h, gz); this.eaves(12, 2.2, colRoof, 0, h + 1, gz); this.box(3.6, 1, 0.2, colPlaque, 0, h - 1.4, gz + 1.0);
  }
  pillarsRing(n, col, h, r = ARENA_P2.r - 2.5, skip = -1) { const A = ARENA_P2; for (let k = 0; k < n; k++) { if (k === skip) continue; const a = k / n * Math.PI * 2 + Math.PI / n, x = A.x + Math.cos(a) * r, z = A.z + Math.sin(a) * r; this.box(1.2, h, 1.2, col, x, 0.5, z); this.collide(x, z, 1.2, 1.2); } }
  // 實例化樹木（避開主路）
  trees(N, parts, zMax = 58, zMin = -60, clear = 7) {
    const im = new THREE.InstancedMesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0, tries = 0;
    while (n < N && tries++ < 6000) { const x = -58 + this.r() * 116, z = zMax - this.r() * (zMax - zMin); if (Math.abs(x) < clear || (Math.abs(x) < 28 && this.r() < 0.6)) continue; const s = 0.8 + this.r() * 0.7; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.r() * 6); m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(n++, m); if (Math.abs(x) < 30) this.boxes.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 0.4, maxZ: z + 0.4 }); }
    im.count = n; this.root.add(im);
  }
  // 跟著鏡頭的粒子（落葉、沙暴、火星、金光）
  particles({ n = 600, color, size = 0.14, vy = -1, drift = 0.5, wind = 0, h = 18, opacity = 0.8, add = true }) {
    const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (this.r() - 0.5) * 70; pos[i * 3 + 1] = this.r() * h; pos[i * 3 + 2] = (this.r() - 0.5) * 70; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false })); this.root.add(pts);
    this.anims.push((dt, t) => {
      const c = this.scene.userData.camPos; if (c) pts.position.set(c.x, 0, c.z); if (this.calmed && this.T.calmHide) pts.visible = false;
      const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.array[i * 3 + 1] + dt * vy * (0.6 + (i % 5) * 0.2); let x = a.array[i * 3] + Math.sin(t + i) * dt * drift + dt * wind; if (y < 0) y += h; if (y > h) y -= h; if (x > 35) x -= 70; a.array[i * 3] = x; a.array[i * 3 + 1] = y; } a.needsUpdate = true;
    });
  }
  // 落雷（十絕陣天絕陣用；StoryBase 危險區也會呼叫）
  strike(x, z) {
    const pts = []; let px = x + (Math.random() - 0.5) * 2, py = 40; for (let i = 0; i < 10; i++) { pts.push(new THREE.Vector3(px, py, z + (Math.random() - 0.5))); px = x + (Math.random() - 0.5) * 3 * (1 - i / 10); py -= 4; } pts.push(new THREE.Vector3(x, 0, z));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: 1 })); this.root.add(line); this.bolts.push({ line, t: 0 }); this.flash = 1;
  }
  update(dt, t) {
    super.update(dt, t);
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t += dt; b.line.material.opacity = Math.max(0, 1 - b.t * 4); if (b.t > 0.3) { this.root.remove(b.line); b.line.geometry.dispose(); this.bolts.splice(i, 1); } }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 4); this.scene.background.copy(this.sky).lerp(_c.set(0xe8e0ff), this.flash * 0.6); if (this.scene.fog) this.scene.fog.color.copy(this.scene.background); this.hemi.intensity = (this.T.hemi[2] ?? 1) + this.flash * 1.2; }
  }
  calm(sky, fog) { this.calmed = true; this.sky.set(sky); this.scene.background.copy(this.sky); if (this.scene.fog) { this.scene.fog.color.set(fog ?? sky); this.scene.fog.near = 50; this.scene.fog.far = 200; } this.hemi.intensity = (this.T.hemi[2] ?? 1) + 0.3; }
}

