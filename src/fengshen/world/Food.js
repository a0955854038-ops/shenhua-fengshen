// 補血食物：地上擺放／妖獸掉落的包子、仙桃，走過去就吃（滿血時不吃，留著）。
// 每位玩家各自撿（連線時不同步，大家都有自己的一份）。
import * as THREE from 'three';

export const FOOD_TYPES = {
  bun: { name: '包子', heal: 0.3, make: () => makeBun(), ring: 0xffe6a0 },
  drum: { name: '烤雞腿', heal: 0.45, make: () => makeDrum(), ring: 0xffc080 },
  peach: { name: '仙桃', heal: 0.6, make: () => makePeach(), ring: 0xffb0a0 },
};
const PICK_R = 1.3; // 撿取距離（公尺）

// 平滑過渡 0→1
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function makeBun() {
  // 包子：一顆球變形——底部壓平、上半圓頂；頂端一圈螺旋褶子往中間收成一個小尖。底下墊竹蒸籠，一看就是包子。
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.2, 96, 48), P = geo.attributes.position, v = new THREE.Vector3(), col = [], cHi = new THREE.Color(0xfffaf0), cLo = new THREE.Color(0xd8c4a4), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const y = v.y / 0.2, ang = Math.atan2(v.z, v.x);
    let yy = y < 0 ? y * 0.35 : y * 0.78; // 底部扁、上面圓頂
    const k = sstep(0.15, 0.85, y); // 越靠頂端褶子越明顯
    const w = Math.sin(ang * 12 + y * 7); const pleat = (Math.pow(Math.abs(w), 0.6) * Math.sign(w)) * 0.13 * k; // 12 道螺旋褶
    c.copy(cLo).lerp(cHi, 1 - k * (0.5 - 0.5 * w) * 0.9); col.push(c.r, c.g, c.b); // 褶子凹處上一點陰影
    const pinch = 1 - 0.7 * sstep(0.75, 1, y); // 頂端收口
    const sc = (1 + pleat) * pinch * (y < 0 ? 1.02 : 1); v.x *= sc; v.z *= sc;
    if (y > 0.9) yy += (y - 0.9) * 0.9; // 收口的小尖
    v.y = yy * 0.2; P.setXYZ(i, v.x, v.y, v.z);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const bun = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); bun.position.y = 0.02; g.add(bun);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.8 })); knot.position.y = 0.17; knot.scale.y = 0.7; g.add(knot); // 收口的小結
  // 竹蒸籠：一圈竹片外框＋底座
  const bamboo = new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: 0x9a7444, roughness: 0.9 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.1, 32, 1, true), bamboo); rim.position.y = -0.03; rim.material.side = THREE.DoubleSide; g.add(rim);
  for (const y of [-0.075, 0.015]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.008, 6, 40), dark); band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.012, 32), dark); base.position.y = -0.075; g.add(base);
  return g;
}
function makePeach() {
  // 仙桃（壽桃）：圓胖的桃身、頂端微彎的桃尖、從桃尖往下一道凹線；底部米白 → 粉紅 → 桃尖深粉紅；底下兩片葉子
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.2, 64, 44), P = geo.attributes.position, col = [], v = new THREE.Vector3();
  const cBase = new THREE.Color(0xfff2dc), cMid = new THREE.Color(0xffb0b8), cTop = new THREE.Color(0xf04a72), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const y = v.y / 0.2, ang = Math.atan2(v.z, v.x);
    const front = Math.cos(ang - Math.PI / 2); // +z 面＝凹線那一面
    const crease = Math.exp(-Math.pow(Math.atan2(Math.sin(ang - Math.PI / 2), Math.cos(ang - Math.PI / 2)) * 5, 2)) * 0.09 * sstep(-0.6, 0.6, y); // 一道凹線
    const sc = (1 - crease) * (1 - 0.15 * sstep(0.5, 1, y)) * 1.08 * (y < -0.6 ? 1 - (-0.6 - y) * 0.35 : 1); v.x *= sc; v.z *= sc;
    let yy = y * 0.85; const tipK = sstep(0.6, 1, y); yy += tipK * tipK * 0.22; // 桃尖（短而尖）
    v.z -= tipK * tipK * 0.05; // 桃尖往後微彎
    v.y = yy * 0.2; P.setXYZ(i, v.x, v.y, v.z);
    const k = sstep(-0.5, 1.05, y + front * 0.15); c.copy(cBase).lerp(cMid, sstep(0, 0.55, k)); c.lerp(cTop, sstep(0.55, 1, k)); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: 0x2a0810, emissiveIntensity: 0.15 })); body.position.y = 0.03; g.add(body);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.6, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 6), leafM); l.scale.set(0.42, 0.05, 1); l.position.set(sx * 0.1, -0.12, 0.03); l.rotation.set(0.15, sx * 0.9, sx * 0.25); g.add(l);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.2), new THREE.MeshStandardMaterial({ color: 0x2c6a2a })); vein.position.copy(l.position).add(new THREE.Vector3(0, 0.006, 0)); vein.rotation.copy(l.rotation); g.add(vein); }
  return g;
}
function makeDrum() {
  // 烤雞腿：一端圓胖、往骨頭收細的肉（烤得金黃、邊緣焦褐），露出一截白骨，骨頭末端兩顆圓節
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(0.16, 48, 32), P = geo.attributes.position, v = new THREE.Vector3(), col = [];
  const cGold = new THREE.Color(0xd98a3a), cBrown = new THREE.Color(0x8a4a1c), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const t = v.y / 0.16; // -1（骨頭端）… 1（肉胖端）
    const w = t < 0 ? 1 - 0.62 * sstep(0, 1, -t) : 1 + 0.08 * Math.sin(t * Math.PI); v.x *= w; v.z *= w; v.y *= 1.55;
    const n = Math.sin(v.x * 60 + v.y * 37) * Math.sin(v.z * 53 - v.y * 21); // 烤痕斑駁
    c.copy(cGold).lerp(cBrown, Math.min(1, Math.max(0, 0.25 + n * 0.35 + sstep(0.4, 1, Math.abs(t)) * 0.3))); col.push(c.r, c.g, c.b);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const meat = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: 0x301000, emissiveIntensity: 0.2 }));
  const boneM = new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.6 });
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.16, 12), boneM); bone.position.y = -0.3;
  const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), boneM), k2 = k1.clone(); k1.position.set(0.028, -0.39, 0); k2.position.set(-0.028, -0.39, 0);
  const leg = new THREE.Group(); leg.add(meat, bone, k1, k2); leg.rotation.z = -1.0; leg.scale.setScalar(0.78); leg.position.set(-0.02, 0.0, 0); g.add(leg); // 斜放，骨頭朝右下
  return g;
}

// 每種食物的模型只建一次，之後都用 clone（共用幾何和材質）——吃掉／掉落時不會再建材質、不會重新編譯 shader
const PROTO = {};
function proto(type) {
  const T = FOOD_TYPES[type]; if (!T) return null;
  if (!PROTO[type]) {
    const g = new THREE.Group(), m = T.make(); m.position.y = 0.6; g.add(m);
    // 腳下的光圈：不用 PointLight（場景燈數一變，全部材質都要重新編譯，吃到食物時就會卡一下）
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.6, 32), new THREE.MeshBasicMaterial({ color: T.ring, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: T.ring, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
    PROTO[type] = g;
  }
  return PROTO[type];
}

export class FoodField {
  constructor(scene, list = [], { dropRate = 0 } = {}) {
    this.scene = scene; this.items = []; this.dropRate = dropRate; this.t = 0;
    for (const [type, x, z] of list) this.add(type, x, z);
    // 預熱：三種食物各放一個在地底下（看不到、不會畫），讓載入關卡時就把材質編譯好，敵人第一次掉落時不卡
    this.warm = new THREE.Group(); this.warm.position.y = -500;
    for (const type of Object.keys(FOOD_TYPES)) this.warm.add(proto(type).clone());
    scene.add(this.warm);
  }
  add(type, x, z) {
    const P = proto(type); if (!P) return null; const T = FOOD_TYPES[type];
    const root = P.clone(); root.position.set(x, 0, z); const m = root.children[0], ring = root.children[1];
    this.scene.add(root);
    const it = { type, T, pos: root.position, root, mesh: m, ring, phase: Math.random() * 6, alive: true }; this.items.push(it); return it;
  }
  // 敵人倒下時有機率掉食物（Boss 不掉）
  maybeDrop(e) {
    // 敵人隨機掉食物：越強的敵人越容易掉、掉的越好。一般小妖幾乎不掉；頭目、精英才比較常掉。
    if (!(this.dropRate > 0) || e.isBoss || e.type === 'stele') return;
    const hp = e.hpMax || 0, tier = hp >= 300 ? 2 : hp >= 150 ? 1 : 0;
    if (Math.random() >= [0.02, 0.1, 0.22][tier] * this.dropRate) return;
    const r = Math.random(), type = tier === 0 ? 'bun' : tier === 1 ? (r < 0.7 ? 'bun' : 'drum') : (r < 0.3 ? 'bun' : r < 0.8 ? 'drum' : 'peach');
    this.add(type, e.pos.x, e.pos.z);
  }
  nearest(p, r) { let best = null, bd = r; for (const it of this.items) if (it.alive) { const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z); if (d < bd) { bd = d; best = it; } } return best; }
  update(dt, hero, game) {
    this.t += dt;
    for (const it of this.items) {
      if (!it.alive) continue;
      it.mesh.position.y = 0.6 + Math.sin(this.t * 2.2 + it.phase) * 0.08; it.mesh.rotation.y += dt * 1.2;
      it.ring.scale.setScalar(1 + 0.12 * Math.sin(this.t * 3 + it.phase)); // 光圈一縮一放（材質共用，所以改用縮放不用透明度）
      if (!hero || !hero.alive || hero.hp >= hero.hpMax) continue; // 滿血不吃
      if (Math.hypot(it.pos.x - hero.pos.x, it.pos.z - hero.pos.z) > PICK_R) continue;
      const heal = Math.max(1, Math.round(hero.hpMax * it.T.heal)), got = Math.min(heal, hero.hpMax - hero.hp);
      hero.hp = Math.min(hero.hpMax, hero.hp + heal); this.remove(it);
      if (game) { game.fx.number(hero.pos, `${it.T.name} +${got}`, 'heal'); game.fx.sound('pickup'); if (game.onFoodEaten) game.onFoodEaten(it); }
    }
    if (this.items.length > 40) this.items = this.items.filter((i) => i.alive);
  }
  remove(it) { it.alive = false; this.scene.remove(it.root); } // 幾何和材質是共用的，不 dispose
  dispose() { for (const it of this.items) if (it.alive) this.remove(it); this.items = []; if (this.warm) { this.scene.remove(this.warm); this.warm = null; } }
}
