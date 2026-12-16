// 正式戰鬥特效（所有關卡共用）：
//  • 武器拖尾：揮擊、技能時從武器根部到尖端拉出漸隱的光帶（依角色元素色）
//  • 火花：沿速度方向拉長的光條，受重力下墜（取代原本的小四面體）
//  • 命中閃光與地面塵煙
//  • 神化光效：腳下旋轉法陣＋向上飄散的靈火，神化光柱改為流動雜訊光柱
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3();

// ---- 武器拖尾 ----
const TRAIL_VS = 'attribute float aAge; attribute float aSide; varying float vAge; varying float vSide; void main(){ vAge = aAge; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const TRAIL_FS = `uniform vec3 uColor; uniform float uFade; varying float vAge; varying float vSide;
  void main(){ float a = pow(1.0 - vAge, 1.6) * smoothstep(0.0, 0.25, vSide) * uFade; vec3 core = mix(uColor, vec3(1.0), pow(vSide, 3.0) * (1.0 - vAge));
    gl_FragColor = vec4(core * 1.6, a); }`;
class Trail {
  constructor(scene, max = 24) {
    this.max = max; this.pts = []; this.fade = 0;
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 2 * 3); this.age = new Float32Array(max * 2); this.side = new Float32Array(max * 2);
    for (let i = 0; i < max; i++) { this.side[i * 2] = 0; this.side[i * 2 + 1] = 1; }
    const idx = []; for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aAge', new THREE.BufferAttribute(this.age, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSide', new THREE.BufferAttribute(this.side, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(0xffd28a) }, uFade: { value: 0 } }, vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.userData.noShadow = true; scene.add(this.mesh); this.g = g;
  }
  update(dt, base, tip, active, color) {
    const life = 0.16;
    for (const p of this.pts) p.t += dt; while (this.pts.length && this.pts[this.pts.length - 1].t > life) this.pts.pop();
    if (active && base) { this.pts.unshift({ b: base.clone(), e: tip.clone(), t: 0 }); if (this.pts.length > this.max) this.pts.length = this.max; }
    this.fade += ((active ? 1 : 0) - this.fade) * Math.min(1, dt * (active ? 30 : 10)); this.mat.uniforms.uFade.value = this.fade; if (color != null) this.mat.uniforms.uColor.value.set(color);
    const n = this.pts.length; this.mesh.visible = n > 1 && this.fade > 0.02; if (!this.mesh.visible) return;
    for (let i = 0; i < this.max; i++) { const p = this.pts[Math.min(i, n - 1)]; const k = i * 6; this.pos[k] = p.b.x; this.pos[k + 1] = p.b.y; this.pos[k + 2] = p.b.z; this.pos[k + 3] = p.e.x; this.pos[k + 4] = p.e.y; this.pos[k + 5] = p.e.z; const ag = Math.min(1, p.t / life); this.age[i * 2] = this.age[i * 2 + 1] = i < n ? ag : 1; }
    this.g.setDrawRange(0, Math.max(0, (n - 1) * 6)); this.g.attributes.position.needsUpdate = true; this.g.attributes.aAge.needsUpdate = true;
  }
}

// ---- 火花光條 ----
class Streaks {
  constructor(scene, max = 400) {
    this.max = max; this.list = [];
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 4 * 3); this.col = new Float32Array(max * 4 * 4); const uv = new Float32Array(max * 4 * 2), idx = [];
    for (let i = 0; i < max; i++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 color; varying vec4 vC; varying vec2 vUv; void main(){ vC = color; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec4 vC; varying vec2 vUv; void main(){ float a = (1.0 - abs(vUv.y * 2.0 - 1.0)) * smoothstep(0.0, 0.3, vUv.x); gl_FragColor = vec4(vC.rgb * 2.0, vC.a * a); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.userData.noShadow = true; scene.add(this.mesh); this.g = g;
  }
  burst(p, color, n, speed = 9) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n && this.list.length < this.max; i++) { const a = Math.random() * Math.PI * 2, up = 0.2 + Math.random() * 0.9, s = speed * (0.4 + Math.random() * 0.8); this.list.push({ p: new THREE.Vector3(p.x, (p.y || 0) + 1.1, p.z), v: new THREE.Vector3(Math.cos(a) * s * (1 - up * 0.5), up * s, Math.sin(a) * s * (1 - up * 0.5)), t: 0, life: 0.25 + Math.random() * 0.3, c: c.clone().lerp(new THREE.Color(1, 1, 1), Math.random() * 0.5), w: 0.035 + Math.random() * 0.03 }); }
  }
  update(dt, camera) {
    const L = this.list; let n = 0; const cp = camera.position;
    for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; s.t += dt; if (s.t > s.life) { L.splice(i, 1); continue; } s.v.y -= 16 * dt; s.v.multiplyScalar(1 - dt * 2.5); s.p.addScaledVector(s.v, dt); if (s.p.y < 0.02) { s.p.y = 0.02; s.v.y *= -0.35; } }
    for (const s of L) {
      _a.copy(s.p); _b.copy(s.p).addScaledVector(s.v, -0.035); _d.subVectors(_a, cp); _c.subVectors(_a, _b).cross(_d).normalize().multiplyScalar(s.w);
      const k = n * 12; for (const [j, P, sg] of [[0, _b, -1], [1, _a, -1], [2, _b, 1], [3, _a, 1]]) { this.pos[k + j * 3] = P.x + _c.x * sg; this.pos[k + j * 3 + 1] = P.y + _c.y * sg; this.pos[k + j * 3 + 2] = P.z + _c.z * sg; }
      const al = 1 - s.t / s.life; for (let j = 0; j < 4; j++) this.col.set([s.c.r, s.c.g, s.c.b, al], n * 16 + j * 4); n++;
    }
    this.g.setDrawRange(0, n * 6); this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.mesh.visible = n > 0;
  }
}

// ---- 神化法陣（腳下）：程序化符文圈 ----
const RUNE_FS = `uniform float uTime; uniform vec3 uColor; uniform float uK; varying vec2 vUv;
  void main(){ vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
    float ring = smoothstep(0.02, 0.0, abs(r - 0.92)) + smoothstep(0.015, 0.0, abs(r - 0.78)) * 0.8 + smoothstep(0.012, 0.0, abs(r - 0.45)) * 0.6;
    float runes = step(0.8, r) * step(r, 0.9) * step(0.55, fract((a + uTime * 0.6) * 5.093)) * step(fract((a + uTime * 0.6) * 20.37), 0.6);
    float star = smoothstep(0.02, 0.0, abs(fract((a - uTime * 0.3) * 0.955) - 0.5) * r * 2.0 - 0.02) * step(r, 0.78);
    float glow = exp(-r * r * 4.0) * 0.35;
    float v = (ring + runes * 0.9 + star * 0.5 + glow) * uK * (0.8 + 0.2 * sin(uTime * 6.0));
    gl_FragColor = vec4(uColor * v * 1.5, v * smoothstep(1.0, 0.9, r)); }`;

// ---- 流動光柱（取代平面圓柱）----
const PILLAR_FS = `uniform float uTime; uniform vec3 uColor; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    float s = n(vec2(vUv.x * 18.0, vUv.y * 3.0 - uTime * 4.0)) * n(vec2(vUv.x * 7.0 + 3.0, vUv.y * 1.5 - uTime * 2.2));
    float fadeY = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.4, 1.0, vUv.y));
    float a = (fres * 0.8 + s * 0.9) * fadeY * uK; gl_FragColor = vec4(mix(uColor, vec3(1.0), s * 0.5) * a * 1.4, a); }`;
const PILLAR_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * normal; vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }';

// ---- 閃電：鋸齒主幹＋分岔，面向鏡頭的光帶；每 0.05 秒重新抖動 ----
class Bolts {
  constructor(scene, max = 4000) {
    this.max = max; this.list = [];
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 4 * 3); this.col = new Float32Array(max * 4 * 4); const uv = new Float32Array(max * 4 * 2), idx = [];
    for (let i = 0; i < max; i++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); const a = i * 4; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 color; varying vec4 vC; varying vec2 vUv; void main(){ vC = color; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec4 vC; varying vec2 vUv; void main(){ float d = abs(vUv.y * 2.0 - 1.0); float core = smoothstep(0.35, 0.0, d); float glow = (1.0 - d) * 0.55; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), core) * 2.2, vC.a * (core + glow)); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.userData.noShadow = true; scene.add(this.mesh); this.g = g;
  }
  add(a, b, color, { life = 0.32, width = 0.16, branches = 3, jag = 0.045 } = {}) { this.list.push({ a: a.clone(), b: b.clone(), c: new THREE.Color(color), t: 0, life, width, branches, jag, segs: null, rt: 0 }); }
  build(B) { // 產生折線（主幹＋分岔）
    const segs = [], L = B.a.distanceTo(B.b), n = Math.max(8, Math.round(L / 0.45)), dir = new THREE.Vector3().subVectors(B.b, B.a), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), up = new THREE.Vector3().crossVectors(dir, side).normalize();
    const jag = Math.min(L * B.jag, 1.6), line = (p0, p1, k, w) => { const m = Math.max(3, Math.round(k)); let prev = p0.clone(); for (let i = 1; i <= m; i++) { const t = i / m, q = new THREE.Vector3().lerpVectors(p0, p1, t); if (i < m) q.addScaledVector(side, (Math.random() - 0.5) * jag * (1 - Math.abs(t * 2 - 1) * 0.5)).addScaledVector(up, (Math.random() - 0.5) * jag); segs.push([prev, q, w]); prev = q; } return segs; };
    const main = line(B.a, B.b, n, B.width);
    for (let k = 0; k < B.branches; k++) { const s0 = main[Math.floor(Math.random() * main.length * 0.8)]; if (!s0) continue; const st = s0[1].clone(), e = st.clone().add(new THREE.Vector3((Math.random() - 0.5) * L * 0.35, -Math.random() * L * 0.2, (Math.random() - 0.5) * L * 0.35)); line(st, e, n * 0.35, B.width * 0.5); }
    return segs;
  }
  update(dt, camera) {
    let n = 0; const cp = camera.position;
    for (let i = this.list.length - 1; i >= 0; i--) { const B = this.list[i]; B.t += dt; if (B.t > B.life) { this.list.splice(i, 1); continue; } if ((B.rt -= dt) <= 0) { B.rt = 0.05; B.segs = this.build(B); } }
    for (const B of this.list) {
      const fl = (1 - B.t / B.life) * (0.65 + Math.random() * 0.35);
      for (const [p0, p1, w] of B.segs) { if (n >= this.max) break;
        _d.subVectors(p0, cp); _c.subVectors(p1, p0).cross(_d).normalize().multiplyScalar(w);
        const k = n * 12; for (const [j, P, sg] of [[0, p0, -1], [1, p1, -1], [2, p0, 1], [3, p1, 1]]) { this.pos[k + j * 3] = P.x + _c.x * sg; this.pos[k + j * 3 + 1] = P.y + _c.y * sg; this.pos[k + j * 3 + 2] = P.z + _c.z * sg; }
        for (let j = 0; j < 4; j++) this.col.set([B.c.r, B.c.g, B.c.b, fl], n * 16 + j * 4); n++; }
    }
    this.g.setDrawRange(0, n * 6); this.g.attributes.position.needsUpdate = true; this.g.attributes.color.needsUpdate = true; this.mesh.visible = n > 0;
  }
}

// ---- 掌氣：半透明的氣勁衝擊（多層扭曲光環＋前端錐形氣罩），沿途揚起塵土 ----
const QI_FS = `uniform float uTime; uniform vec3 uColor; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
  void main(){ float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
    float rip = 0.5 + 0.5 * sin(vUv.y * 30.0 - uTime * 26.0 + sin(vUv.x * 18.0) * 1.5);
    float a = (fres * 0.9 + rip * 0.15) * uK * smoothstep(0.0, 0.3, vUv.y) * (0.6 + 0.4 * fres); gl_FragColor = vec4(mix(uColor, vec3(1.0), fres * 0.6) * a * 1.3, a); }`;

export class VfxHD {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera; this.trail = new Trail(scene); this.streaks = new Streaks(scene); this.t = 0;
    this.rune = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffc060) }, uK: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: RUNE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.rune.renderOrder = 4; this.rune.userData.noShadow = true; this.rune.frustumCulled = false; scene.add(this.rune);
    this.pillars = []; this.emberT = 0; this.enabled = true; this.bolts = new Bolts(scene); this.qis = []; this.qiGeo = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
  }
  // 依角色武器找出拖尾的根部與尖端（世界座標）
  weaponSegment(hero) {
    const v = hero.view; if (!v || !v.isGlb) return null;
    if (v.spear) {
      const s = v.spear; if (!s.userData.axis) { const bb = new THREE.Box3().setFromObject(s); const loc = s.worldToLocal(bb.min.clone()), loc2 = s.worldToLocal(bb.max.clone()); const size = loc2.clone().sub(loc); const ax = Math.abs(size.x) > Math.abs(size.y) ? (Math.abs(size.x) > Math.abs(size.z) ? 'x' : 'z') : (Math.abs(size.y) > Math.abs(size.z) ? 'y' : 'z'); s.userData.axis = ax; s.userData.lo = Math.min(loc[ax], loc2[ax]); s.userData.hi = Math.max(loc[ax], loc2[ax]); }
      const ax = s.userData.axis, lo = s.userData.lo, hi = s.userData.hi; _a.set(0, 0, 0); _a[ax] = lo + (hi - lo) * 0.45; _b.set(0, 0, 0); _b[ax] = hi; return [s.localToWorld(_a.clone()), s.localToWorld(_b.clone())];
    }
    const T = v.trailDef; // 模型自帶的武器：用設定好的槍尾→槍頭，殘影從槍身中段到槍頭
    if (T && v.bones[T.bone]) { const b = v.bones[T.bone]; _a.fromArray(T.from); _b.fromArray(T.to); const m = _a.clone().lerp(_b, 0.45); return [b.localToWorld(m), b.localToWorld(_b.clone())]; }
    const info = v.weaponBoneName && v.bones[v.weaponBoneName]; const hand = info || v.bones.mixamorigRightHand || v.bones.RightHand;
    if (!hand || !hand.parent) return null; hand.getWorldPosition(_a); hand.parent.getWorldPosition(_b); _v.subVectors(_a, _b).normalize(); return [_a.clone().addScaledVector(_v, 0.3), _a.clone().addScaledVector(_v, 1.7)];
  }
  sparks(pos, color, n) { if (this.enabled) this.streaks.burst(pos, color, Math.round(n * 2.2)); }
  pillar(pos, color) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.6, 36, 32, 1, true), new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uK: { value: 1 } }, vertexShader: PILLAR_VS, fragmentShader: PILLAR_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.set(pos.x, 18, pos.z); m.userData.noShadow = true; this.scene.add(m); this.pillars.push({ m, t: 0 });
  }
  // 閃電：from → to
  lightning(from, to, color = 0x9fd8ff, opts) { if (!this.enabled) return; this.bolts.add(from, to, color, opts); this.bolts.add(from, to, color, { ...(opts || {}), width: ((opts && opts.width) || 0.16) * 0.6, branches: 1, life: ((opts && opts.life) || 0.32) * 0.8 }); this.streaks.burst(to, color, 10, 7); }
  // 天降落雷：從高空打到地面＋地面閃光
  skyStrike(pos, color = 0x9fd8ff, fx) { if (!this.enabled) return; const top = new THREE.Vector3(pos.x + (Math.random() - 0.5) * 3, 26, pos.z + (Math.random() - 0.5) * 3); this.bolts.add(top, new THREE.Vector3(pos.x, 0.1, pos.z), color, { width: 0.32, branches: 5, jag: 0.08, life: 0.38 }); this.streaks.burst({ x: pos.x, y: -0.8, z: pos.z }, color, 14, 9); if (fx && fx.vfx) { fx.vfx.emit({ fr: 0, p: { x: pos.x, y: 0.12, z: pos.z }, life: 0.45, s0: 0.5, s1: 5, col: color, flat: true }); fx.vfx.emit({ fr: 13, p: { x: pos.x, y: 1.2, z: pos.z }, life: 0.25, s0: 4, s1: 1, col: 0xffffff }); fx.vfx.dust({ x: pos.x, z: pos.z }); } }
  // 掌氣：回傳物件，由 Combat 的投射物每幀更新位置
  palmQi(color = 0xe8f4ff) {
    const g = new THREE.Group(); g.userData.noShadow = true;
    const mk = (k, op) => { const m = new THREE.Mesh(this.qiGeo, new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uK: { value: op } }, vertexShader: PILLAR_VS, fragmentShader: QI_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.scale.set(k, k * 1.6, k); g.add(m); return m; };
    const shells = [mk(0.75, 0.8), mk(1.05, 0.45), mk(1.35, 0.25)]; shells.forEach((m, i) => { m.position.z = -i * 0.55; });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); core.position.z = 0.25; g.add(core);
    this.scene.add(g); const Q = { g, shells, t: 0, dustT: 0 }; this.qis.push(Q); return Q;
  }
  removeQi(Q, fx) { const i = this.qis.indexOf(Q); if (i >= 0) this.qis.splice(i, 1); this.scene.remove(Q.g); Q.g.traverse((o) => { if (o.material) o.material.dispose(); }); if (fx && fx.vfx) { const p = Q.g.position; for (let k = 0; k < 6; k++) fx.vfx.dust({ x: p.x + (Math.random() - 0.5) * 2, z: p.z + (Math.random() - 0.5) * 2 }); fx.vfx.emit({ fr: 0, p: { x: p.x, y: 1.1, z: p.z }, life: 0.35, s0: 1, s1: 5, col: 0xffffff }); } }
  updateQi(Q, dt, pos, yaw, fx) {
    Q.t += dt; Q.g.position.set(pos.x, 1.1, pos.z); Q.g.rotation.y = yaw; const pulse = 0.8 + Math.sin(Q.t * 30) * 0.04 + Math.min(Q.t * 1.0, 0.5);
    Q.g.scale.setScalar(pulse); for (const m of Q.shells) m.material.uniforms.uTime.value = Q.t;
    // 沿途揚起塵土（地面兩側往外翻起）
    if (fx && fx.vfx && (Q.dustT -= dt) <= 0) { Q.dustT = 0.035; const sx = Math.cos(yaw), sz = -Math.sin(yaw); for (const s of [-1, 1]) fx.vfx.emit({ fr: 9, p: { x: pos.x + sx * s * 0.9, y: 0.25, z: pos.z + sz * s * 0.9 }, v: { x: sx * s * (2 + Math.random() * 2), y: 1.2 + Math.random() * 1.5, z: sz * s * (2 + Math.random() * 2) }, life: 0.9, s0: 0.7, s1: 2.4, col: 0xa8957a, a: 0.55, alpha: true }); }
  }
  update(dt, hero, fx, colorOf) {
    this.bolts.update(dt, this.camera);
    this.t += dt; const col = colorOf ? colorOf(hero) : 0xffd28a;
    const active = this.enabled && hero && (hero.state === 'attack' || hero.state === 'skill') && hero.alive !== false;
    const seg = active ? this.weaponSegment(hero) : null; this.trail.update(dt, seg && seg[0], seg && seg[1], !!seg, col);
    this.streaks.update(dt, this.camera);
    // 神化法陣與靈火
    const div = !!(hero && hero.divine), R = this.rune, u = R.material.uniforms; u.uTime.value = this.t; u.uK.value += ((div ? 1 : 0) - u.uK.value) * Math.min(1, dt * 4); u.uColor.value.set(col);
    R.visible = u.uK.value > 0.02; if (R.visible) { R.position.set(hero.pos.x, (hero.pos.y || 0) + 0.06, hero.pos.z); R.scale.setScalar(3.4 + (hero.radius || 0.5) * 2); }
    if (div && fx && fx.vfx && (this.emberT -= dt) <= 0) { this.emberT = 0.05; const a = Math.random() * 6.28, r = 0.6 + Math.random() * 1.2; fx.vfx.emit({ fr: 1, p: { x: hero.pos.x + Math.cos(a) * r, y: 0.3 + Math.random() * 1.5, z: hero.pos.z + Math.sin(a) * r }, v: { x: 0, y: 1.6 + Math.random() * 1.5, z: 0 }, life: 0.9, s0: 0.22, s1: 0.04, col }); }
    for (let i = this.pillars.length - 1; i >= 0; i--) { const P = this.pillars[i]; P.t += dt; const k = P.t / 1.2; P.m.material.uniforms.uTime.value = this.t; P.m.material.uniforms.uK.value = Math.max(0, k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85); P.m.scale.set(1 + k * 0.4, 1, 1 + k * 0.4); if (k >= 1) { this.scene.remove(P.m); P.m.geometry.dispose(); P.m.material.dispose(); this.pillars.splice(i, 1); } }
  }
}
