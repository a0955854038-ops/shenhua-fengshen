// 粒子技能特效（貼圖：Kenney Particle Pack，CC0，見 ASSET_INDEX.md／public/vfx/KENNEY_LICENSE.txt）
// 一張 4×4 灰階貼圖集（亮度＝透明度，執行時染色）；兩個 instanced 批次（加法混合：光、火、電；一般混合：煙塵），各 1 個 draw call。
// 粒子可「面向鏡頭」或「平貼地面」（衝擊環、法陣）。開關與密度在 FS_FX.vfx（GM 編輯器可調）。
import * as THREE from 'three';
import { FS_FX } from '../config.js';

// 貼圖集格位（順序同 tools/build-vfx-atlas.mjs FRAMES）
export const FR = { ring: 0, glow: 1, flame: 2, fire: 3, light: 4, cross: 5, blast: 6, burst: 7, slash: 8, smoke: 9, bolt: 10, bolt2: 11, star: 12, flare: 13, streak: 14, twirl: 15 };
const VS = `attribute vec3 iPos; attribute vec4 iData; attribute vec4 iColor; varying vec2 vUv; varying vec4 vCol;
void main() {
  float fr = iData.w; bool onGround = fr < 0.0; fr = onGround ? -fr - 1.0 : fr;
  vec2 p = position.xy * iData.xy; float c = cos(iData.z), s = sin(iData.z); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  vec4 mv = onGround ? viewMatrix * vec4(iPos + vec3(p.x, 0.0, -p.y), 1.0) : viewMatrix * vec4(iPos, 1.0) + vec4(p, 0.0, 0.0);
  gl_Position = projectionMatrix * mv;
  vUv = (uv + vec2(mod(fr, 4.0), 3.0 - floor(fr / 4.0))) / 4.0; vCol = iColor;
}`;
const FSH = `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol;
void main() { float a = texture2D(map, vUv).r * vCol.a; if (a < 0.004) discard; gl_FragColor = vec4(vCol.rgb, a); }`;

class Batch {
  constructor(scene, tex, max, blending) {
    this.max = max; this.n = 0;
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.aPos = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aData = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    for (const a of [this.aPos, this.aData, this.aCol]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.aPos); g.setAttribute('iData', this.aData); g.setAttribute('iColor', this.aCol); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: tex } }, vertexShader: VS, fragmentShader: FSH, transparent: true, depthWrite: false, blending, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh); this.g = g;
  }
}

export class Vfx {
  constructor(scene) {
    this.scene = scene; this.list = []; this.ready = false;
    const tex = new THREE.TextureLoader().load('./vfx/vfx_atlas.png', () => { this.ready = true; }, undefined, () => { this.ready = false; });
    tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.add = new Batch(scene, tex, 1800, THREE.AdditiveBlending); this.alpha = new Batch(scene, tex, 400, THREE.NormalBlending);
    this._c = new THREE.Color();
  }
  get on() { const V = FS_FX.vfx || {}; return V.enabled !== false; }
  get dens() { return Math.max(0, (FS_FX.vfx && FS_FX.vfx.density) ?? 1); }
  get sz() { return (FS_FX.vfx && FS_FX.vfx.size) ?? 1; }
  n(k) { return Math.max(1, Math.round(k * this.dens)); }
  // 產生一顆粒子：fr 格位、p 位置、v 速度、life 秒、s0→s1 大小、sx 寬高比、rot／rv 旋轉、col 顏色、a 透明度、g 重力、drag 阻力、flat 平貼地面、alpha 一般混合
  emit(o) {
    if (!this.on) return; const B = o.alpha ? this.alpha : this.add; if (this.list.length > 2100 || (o.alpha && this.list.filter((q) => q.alpha).length > 380)) return;
    this.list.push({ fr: o.fr, x: o.p.x, y: o.p.y ?? 0, z: o.p.z, vx: o.v ? o.v.x : 0, vy: o.v ? o.v.y : 0, vz: o.v ? o.v.z : 0, t: 0, life: o.life || 0.5,
      s0: (o.s0 ?? 1) * this.sz, s1: (o.s1 ?? o.s0 ?? 1) * this.sz, sx: o.sx || 1, rot: o.rot ?? Math.random() * 6.28, rv: o.rv || 0, col: this._c.set(o.col ?? 0xffffff).clone(), a: o.a ?? 1,
      g: o.g || 0, drag: o.drag || 0, flat: !!o.flat, alpha: !!o.alpha, fadeIn: o.fadeIn ?? 0.08, flicker: o.flicker || 0 });
  }
  update(dt) {
    let na = 0, nb = 0; const A = this.add, Bt = this.alpha;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const q = this.list[i]; q.t += dt; const k = q.t / q.life;
      if (k >= 1) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); continue; }
      const d = Math.max(0, 1 - q.drag * dt); q.vx *= d; q.vy = q.vy * d - q.g * dt; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.rv * dt;
      const B = q.alpha ? Bt : A, j = q.alpha ? nb++ : na++; if (j >= B.max) continue;
      const s = q.s0 + (q.s1 - q.s0) * k, a = q.a * Math.min(1, k / Math.max(0.001, q.fadeIn)) * (1 - k) * (q.flicker ? 1 - q.flicker * Math.random() : 1);
      B.aPos.array.set([q.x, q.y, q.z], j * 3); B.aData.array.set([s * q.sx, s, q.rot, q.flat ? -q.fr - 1 : q.fr], j * 4); B.aCol.array.set([q.col.r, q.col.g, q.col.b, a], j * 4);
    }
    for (const [B, n] of [[A, na], [Bt, nb]]) { B.g.instanceCount = Math.min(n, B.max); if (n) { B.aPos.needsUpdate = true; B.aData.needsUpdate = true; B.aCol.needsUpdate = true; } }
  }
  clear() { this.list.length = 0; }
  rnd(a = 1) { return (Math.random() - 0.5) * 2 * a; }

  // ---- 預設特效 ----
  hit(p, col, crit) { // 命中：閃光＋火花碎片＋小爆
    const y = (p.y || 0) + 1.1, P = { x: p.x, y, z: p.z };
    this.emit({ fr: FR.flare, p: P, life: crit ? 0.26 : 0.16, s0: crit ? 2.6 : 1.5, s1: 0.4, col, rv: 4 });
    this.emit({ fr: FR.burst, p: P, life: 0.2, s0: 0.6, s1: crit ? 2.2 : 1.4, col, a: 0.9 });
    for (let i = 0; i < this.n(crit ? 9 : 5); i++) this.emit({ fr: FR.star, p: P, v: { x: this.rnd(7), y: 2 + Math.random() * 5, z: this.rnd(7) }, life: 0.3 + Math.random() * 0.2, s0: 0.45, s1: 0.1, col, g: 14, drag: 2 });
  }
  slash(p, yaw, range, arcDeg, col, yMul) { // 刀光沿弧線灑出光點
    const th = Math.min(Math.PI * 2, arcDeg * Math.PI / 180), y = (p.y || 0) + 1.0 * yMul;
    for (let i = 0; i < this.n(Math.min(14, 4 + range * 1.5)); i++) {
      const a = yaw - th / 2 + Math.random() * th, r = range * (0.55 + Math.random() * 0.45), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      this.emit({ fr: i % 3 ? FR.glow : FR.star, p: { x, y: y + this.rnd(0.25), z }, v: { x: Math.cos(a) * 2, y: 0.6, z: -Math.sin(a) * 2 }, life: 0.25 + Math.random() * 0.2, s0: 0.5, s1: 0.1, col, drag: 3 });
    }
  }
  shock(p, range, col) { // 地面衝擊環＋塵土
    this.emit({ fr: FR.ring, p: { x: p.x, y: 0.12, z: p.z }, life: 0.45, s0: 0.6, s1: range * 2.3, col, flat: true, fadeIn: 0.02 });
    this.emit({ fr: FR.light, p: { x: p.x, y: 0.1, z: p.z }, life: 0.35, s0: range, s1: range * 1.6, col, flat: true, a: 0.6, rv: 2 });
    for (let i = 0; i < this.n(8); i++) { const a = i / 8 * 6.28; this.emit({ fr: FR.smoke, p: { x: p.x + Math.sin(a), y: 0.4, z: p.z + Math.cos(a) }, v: { x: Math.sin(a) * range * 1.5, y: 0.8, z: Math.cos(a) * range * 1.5 }, life: 0.7, s0: 1.2, s1: 2.6, col: 0x9a8e7a, a: 0.45, alpha: true, drag: 3, rv: 1 }); }
  }
  pillar(p, col) { // 光柱：底部光陣＋向上竄升的光絲
    this.emit({ fr: FR.light, p: { x: p.x, y: 0.12, z: p.z }, life: 0.9, s0: 3, s1: 7, col, flat: true, rv: 3, a: 0.55 });
    this.emit({ fr: FR.cross, p: { x: p.x, y: 1.6, z: p.z }, life: 0.5, s0: 1.6, s1: 3.5, col, rv: 2, a: 0.5 });
    for (let i = 0; i < this.n(16); i++) { const a = Math.random() * 6.28, r = Math.random() * 1.8; this.emit({ fr: FR.streak, p: { x: p.x + Math.cos(a) * r, y: Math.random(), z: p.z + Math.sin(a) * r }, v: { x: 0, y: 10 + Math.random() * 10, z: 0 }, life: 0.6 + Math.random() * 0.3, s0: 2.2, s1: 1.2, sx: 0.25, rot: 0, col }); }
  }
  beamHit(p, col) { this.emit({ fr: FR.flare, p, life: 0.4, s0: 1.8, s1: 0.5, col, rv: 3 }); }
  death(p, col, big) { // 妖獸消散：煙＋光點
    for (let i = 0; i < this.n(big ? 14 : 6); i++) this.emit({ fr: FR.smoke, p: { x: p.x + this.rnd(0.6), y: 0.6 + Math.random(), z: p.z + this.rnd(0.6) }, v: { x: this.rnd(1.5), y: 1 + Math.random() * 1.5, z: this.rnd(1.5) }, life: 0.9 + Math.random() * 0.5, s0: big ? 2 : 1.1, s1: big ? 4 : 2.2, col: 0x5a5260, a: 0.55, alpha: true, drag: 1.5, rv: this.rnd(1) });
    for (let i = 0; i < this.n(big ? 20 : 8); i++) this.emit({ fr: FR.star, p: { x: p.x, y: 1, z: p.z }, v: { x: this.rnd(4), y: 2 + Math.random() * 4, z: this.rnd(4) }, life: 0.6, s0: 0.5, s1: 0.1, col: col ?? 0xffe0a0, g: 4, drag: 1 });
  }
  dust(p) { for (let i = 0; i < this.n(4); i++) this.emit({ fr: FR.smoke, p: { x: p.x + this.rnd(0.4), y: 0.3, z: p.z + this.rnd(0.4) }, v: { x: this.rnd(1.5), y: 0.6, z: this.rnd(1.5) }, life: 0.6, s0: 0.7, s1: 1.6, col: 0x9a8e7a, a: 0.4, alpha: true, drag: 2 }); }
  trail(p, col, s = 0.9) { this.emit({ fr: FR.glow, p, life: 0.3, s0: s, s1: 0.1, col, a: 0.8 }); }
  water(p, r = 2.4) { // 水柱噴發
    this.emit({ fr: FR.ring, p: { x: p.x, y: 0.12, z: p.z }, life: 0.5, s0: 0.5, s1: r * 2.4, col: 0xbfefff, flat: true });
    for (let i = 0; i < this.n(18); i++) this.emit({ fr: i % 2 ? FR.glow : FR.smoke, p: { x: p.x + this.rnd(r * 0.5), y: 0.3, z: p.z + this.rnd(r * 0.5) }, v: { x: this.rnd(2), y: 8 + Math.random() * 7, z: this.rnd(2) }, life: 0.9, s0: 1.1, s1: 0.5, col: 0xcff4ff, g: 16, a: 0.9 });
  }
  strike(p, col = 0xfff36a) { // 落雷
    this.emit({ fr: FR.bolt2, p: { x: p.x, y: 4.5, z: p.z }, life: 0.32, s0: 9, s1: 9, sx: 0.4, rot: 0, col, flicker: 0.6, fadeIn: 0.01 });
    this.emit({ fr: FR.flare, p: { x: p.x, y: 0.6, z: p.z }, life: 0.3, s0: 3.5, s1: 1, col });
    this.emit({ fr: FR.ring, p: { x: p.x, y: 0.12, z: p.z }, life: 0.4, s0: 0.5, s1: 5, col, flat: true });
    for (let i = 0; i < this.n(4); i++) this.emit({ fr: FR.bolt, p: { x: p.x + this.rnd(1.2), y: 0.6 + Math.random(), z: p.z + this.rnd(1.2) }, life: 0.25, s0: 1.6, s1: 1.2, col, flicker: 0.7 });
  }
  // ---- 角色屬性特效（FS_FX.souls[id].element）：light 楊戩（神光）、fox 妲己（狐火）、fire 哪吒（火焰）、thunder 雷震子（雷電）----
  element(el, p, col, k = 1) {
    const y = (p.y || 0) + 1.0, P = { x: p.x, y, z: p.z };
    if (el === 'fox') { for (let i = 0; i < this.n(5 * k); i++) this.emit({ fr: FR.flame, p: { x: p.x + this.rnd(0.5), y: y - 0.3, z: p.z + this.rnd(0.5) }, v: { x: this.rnd(0.6), y: 2 + Math.random() * 2, z: this.rnd(0.6) }, life: 0.5 + Math.random() * 0.3, s0: 0.9 * k, s1: 0.2, sx: 0.6, rot: this.rnd(0.3), col, flicker: 0.3 }); }
    else if (el === 'fire') { this.emit({ fr: FR.fire, p: P, life: 0.35, s0: 1 * k, s1: 2.4 * k, col, rv: 2 }); for (let i = 0; i < this.n(4 * k); i++) this.emit({ fr: FR.flame, p: { x: p.x + this.rnd(0.6), y: y - 0.4, z: p.z + this.rnd(0.6) }, v: { x: this.rnd(1), y: 2.5 + Math.random() * 2, z: this.rnd(1) }, life: 0.45, s0: 1 * k, s1: 0.3, sx: 0.6, rot: this.rnd(0.3), col, flicker: 0.3 }); this.emit({ fr: FR.smoke, p: { x: p.x, y: y + 0.4, z: p.z }, v: { x: 0, y: 1.2, z: 0 }, life: 0.8, s0: 1 * k, s1: 2.2 * k, col: 0x3a302a, a: 0.4, alpha: true }); }
    else if (el === 'thunder') { for (let i = 0; i < this.n(3 * k); i++) this.emit({ fr: FR.bolt, p: { x: p.x + this.rnd(0.6), y: y + this.rnd(0.5), z: p.z + this.rnd(0.6) }, life: 0.2 + Math.random() * 0.1, s0: 1.6 * k, s1: 1.2 * k, col, flicker: 0.7 }); this.emit({ fr: FR.flare, p: P, life: 0.18, s0: 1.8 * k, s1: 0.4, col }); }
    else { this.emit({ fr: FR.cross, p: P, life: 0.3, s0: 1.4 * k, s1: 0.3, col, rv: 5 }); for (let i = 0; i < this.n(4 * k); i++) this.emit({ fr: FR.star, p: P, v: { x: this.rnd(3), y: 1 + Math.random() * 3, z: this.rnd(3) }, life: 0.45, s0: 0.6 * k, s1: 0.1, col, drag: 2 }); }
  }
  // 神化變身：腳下旋轉法陣＋光環＋屬性粒子
  transform(p, col, el) {
    this.emit({ fr: FR.twirl, p: { x: p.x, y: 0.15, z: p.z }, life: 1.3, s0: 3, s1: 6, col, flat: true, rv: 6 });
    this.emit({ fr: FR.twirl, p: { x: p.x, y: 0.18, z: p.z }, life: 1.3, s0: 5, s1: 3, col, flat: true, rv: -5, rot: 1.5 });
    this.emit({ fr: FR.ring, p: { x: p.x, y: 0.2, z: p.z }, life: 0.8, s0: 1, s1: 9, col, flat: true });
    for (let i = 0; i < this.n(6); i++) this.element(el, { x: p.x + this.rnd(1.2), y: Math.random() * 1.5, z: p.z + this.rnd(1.2) }, col, 1.2);
  }
  spin(p, col, r) { this.emit({ fr: FR.twirl, p: { x: p.x, y: 1.0, z: p.z }, life: 0.35, s0: r * 1.6, s1: r * 2.3, col, flat: true, rv: 14 }); }
}
