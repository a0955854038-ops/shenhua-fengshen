// 第二部程序化 Boss 模型（暫代，之後可換 GLB）：介面同 BossModels.js（root／pivot／playAct／update；rage＝目前階段、shielded＝五色神光）
// KongxuanView 孔宣（金甲將軍＋背後五色孔雀翎扇）　WenzhongView 聞仲（騎墨麒麟、天眼、雌雄金鞭）
// SisterView 三霄／金靈聖母（仙女、飄帶、浮空法寶：金斗／金蛟剪／寶珠）　SwordView 誅仙四劍（巨劍）　TongtianView 通天教主／多寶道人（巨大道尊、光環、環繞飛劍）
import * as THREE from 'three';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const glow = (c, o = 0.8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const col = (c, d) => (c ? parseInt(String(c).replace('#', ''), 16) : d);
const RAINBOW = [0xff4a4a, 0xffd34a, 0x4aff7a, 0x4aa0ff, 0xc86aff];
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

class ProcView {
  constructor() { this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot); this.act = 'idle'; this.actT = 0; this.t = 0; this.ts = 1; this.isProc = true; this.rage = 1; }
  playAct(act, o = {}) { const key = o.key ?? act; if (key !== this.key) { this.key = key; this.act = act; this.actT = 0; } this.ts = o.ts ?? 1; }
  update(dt) { this.t += dt; this.actT += dt * this.ts; this.animate(dt); }
  // 共用：攻擊揮動量 0→1→0、死亡倒下量
  swing() { return this.act === 'attack' ? Math.sin(Math.min(1, this.actT * 1.3) * Math.PI) : 0; }
  fall() { return this.act === 'death' ? Math.min(1, this.actT * 0.6) : 0; }
}

// 簡易人形（給孔宣、聞仲騎士、仙女、道尊共用）：回傳各部位
function humanoid(parent, { robe, skin, armor, hair, height = 2, dress = false }) {
  const H = {}, g = H.g = new THREE.Group(); parent.add(g); const k = height / 2;
  if (dress) { mesh(new THREE.ConeGeometry(0.55 * k, 1.3 * k, 12, 1, true), robe, g, 0, 0.65 * k, 0); }
  else for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.12 * k, 0.1 * k, 0.9 * k, 6), armor || robe, g, s * 0.16 * k, 0.45 * k, 0); H[s < 0 ? 'legL' : 'legR'] = l; }
  H.torso = mesh(new THREE.CylinderGeometry(0.3 * k, 0.24 * k, 0.75 * k, 10), armor || robe, g, 0, 1.25 * k, 0);
  H.head = new THREE.Group(); H.head.position.set(0, 1.85 * k, 0); g.add(H.head); mesh(new THREE.SphereGeometry(0.2 * k, 12, 10), skin, H.head);
  if (hair) mesh(new THREE.SphereGeometry(0.21 * k, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hair, H.head, 0, 0.02 * k, -0.02 * k);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.025 * k, 5, 4), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }), H.head, s * 0.07 * k, 0.02 * k, 0.185 * k); e.scale.set(1.2, 0.8, 1); }
  H.arms = [];
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.36 * k, 1.55 * k, 0); g.add(a); mesh(new THREE.CylinderGeometry(0.09 * k, 0.07 * k, 0.75 * k, 6), robe, a, 0, -0.36 * k, 0); mesh(new THREE.SphereGeometry(0.07 * k, 6, 5), skin, a, 0, -0.76 * k, 0); H.arms.push(a); }
  return H;
}

export class KongxuanView extends ProcView {
  constructor(height = 3.6) {
    super(); const k = height / 3.6;
    const gold = lam(0xd8a83a, 0x2a1800), red = lam(0x9a2a1a), skin = lam(0xe8c8a8), dark = lam(0x2a1a14);
    this.body = new THREE.Group(); this.pivot.add(this.body);
    this.H = humanoid(this.body, { robe: red, skin, armor: gold, hair: dark, height: 3.2 });
    const crown = mesh(new THREE.ConeGeometry(0.22, 0.45, 5), gold, this.H.head, 0, 0.42, 0); crown.scale.z = 0.5;
    for (const s of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.04, 0.6, 0.02), lam(0x3ad8b0), this.H.head, s * 0.12, 0.6, -0.05); f.rotation.z = -s * 0.4; } // 冠翎
    const cape = mesh(new THREE.PlaneGeometry(1.2, 1.9), new THREE.MeshLambertMaterial({ color: 0x7a1a12, side: THREE.DoubleSide }), this.body, 0, 1.6, -0.35); cape.rotation.x = 0.12;
    // 偃月刀
    const blade = new THREE.Group(); blade.position.set(0, -1.15, 0.1); this.H.arms[1].add(blade); this.blade = blade;
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), dark, blade, 0, 0.6, 0); const bl = mesh(new THREE.BoxGeometry(0.06, 0.9, 0.35), lam(0xe0e8f0, 0x101820), blade, 0, 2.1, 0.12); bl.rotation.x = 0.2;
    // 五色孔雀翎扇（背後）
    this.fan = new THREE.Group(); this.fan.position.set(0, 2.0, -0.55); this.body.add(this.fan); this.feathers = [];
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Group(), a = (i - 2) * 0.42; f.rotation.z = a; this.fan.add(f);
      const shaft = mesh(new THREE.BoxGeometry(0.06, 2.6, 0.04), lam(0x2a2a2a), f, 0, 1.3, 0);
      const vane = mesh(new THREE.CircleGeometry(0.5, 16), lam(RAINBOW[i], RAINBOW[i] & 0x333333), f, 0, 2.4, 0.03); vane.scale.y = 1.5;
      const eye = mesh(new THREE.CircleGeometry(0.2, 12), new THREE.MeshBasicMaterial({ color: 0x1a3a8a }), f, 0, 2.4, 0.05);
      const gl = mesh(new THREE.CircleGeometry(0.7, 16), glow(RAINBOW[i], 0), f, 0, 2.4, 0.06); gl.scale.y = 1.5; this.feathers.push(gl); void shaft; void eye;
    }
    this.dome = mesh(new THREE.SphereGeometry(2.2, 20, 14), glow(0xffffff, 0), this.pivot, 0, 1.8, 0);
    this.pivot.scale.setScalar(k);
  }
  animate() {
    const t = this.t, sw = this.swing(), fall = this.fall(), walk = this.act === 'walk' || this.act === 'run' ? t * (this.act === 'run' ? 9 : 6) : 0;
    this.body.rotation.x = -fall * 1.4; this.body.position.y = -fall * 0.3;
    this.H.arms[1].rotation.x = -0.4 - sw * 2.2; this.H.arms[1].rotation.z = sw * 0.6; this.H.arms[0].rotation.x = walk ? Math.sin(walk) * 0.4 : -0.2;
    if (this.H.legL) { this.H.legL.rotation.x = walk ? Math.sin(walk) * 0.5 : 0; this.H.legR.rotation.x = walk ? -Math.sin(walk) * 0.5 : 0; }
    this.fan.children.forEach((f, i) => { f.rotation.z = (i - 2) * (0.42 + (this.shielded ? 0.12 : 0)) + Math.sin(t * 1.5 + i) * 0.04; });
    const sh = this.shielded ? 1 : 0; this.feathers.forEach((g, i) => { g.material.opacity = sh * (0.5 + Math.sin(t * 8 + i) * 0.2) + (this.rage >= 2 ? 0.15 : 0); });
    this.dome.material.opacity = sh * (0.12 + Math.sin(t * 6) * 0.04); this.dome.material.color.setHex(RAINBOW[Math.floor(t * 6) % 5]);
  }
}

export class WenzhongView extends ProcView {
  constructor(height = 4.2) {
    super(); const k = height / 4.2;
    const black = lam(0x34304a, 0x1a0a2a), flame = glow(0x8a4aff, 0.7), gold = lam(0xd8a83a, 0x201000), robe = lam(0x2a2a5a), skin = lam(0xd8b898);
    // 墨麒麟
    const q = this.qilin = new THREE.Group(); q.position.y = 1.4; this.pivot.add(q);
    const torso = mesh(new THREE.SphereGeometry(0.9, 14, 10), black, q); torso.scale.set(0.85, 0.8, 1.6);
    for (let i = 0; i < 6; i++) { const sc = mesh(new THREE.ConeGeometry(0.15, 0.4, 4), gold, q, 0, 0.7, 1.0 - i * 0.4); sc.rotation.x = -0.4; } // 背鱗
    const head = this.qhead = new THREE.Group(); head.position.set(0, 0.7, 1.5); q.add(head);
    mesh(new THREE.BoxGeometry(0.6, 0.55, 0.8), black, head); mesh(new THREE.BoxGeometry(0.45, 0.35, 0.5), black, head, 0, -0.1, 0.55);
    const horn = mesh(new THREE.ConeGeometry(0.08, 0.7, 6), gold, head, 0, 0.55, 0.1); horn.rotation.x = -0.5;
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff8a3a }), head, s * 0.22, 0.1, 0.4);
    this.legs = [];
    for (const [x, z] of [[-0.45, 0.9], [0.45, 0.9], [-0.45, -0.9], [0.45, -0.9]]) { const l = new THREE.Group(); l.position.set(x, -0.4, z); q.add(l); mesh(new THREE.CylinderGeometry(0.15, 0.1, 1.0, 6), black, l, 0, -0.5, 0); mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.15, 6), gold, l, 0, -1.0, 0); this.legs.push(l); }
    this.flames = []; for (let i = 0; i < 6; i++) { const f = mesh(new THREE.ConeGeometry(0.2, 0.6, 6, 1, true), flame, q, (i % 2 ? 0.5 : -0.5), -0.5, 0.9 - Math.floor(i / 2) * 0.9); this.flames.push(f); }
    const tail = mesh(new THREE.ConeGeometry(0.15, 1.0, 6), black, q, 0, 0.3, -1.6); tail.rotation.x = -2.2;
    // 騎士聞仲
    const rider = new THREE.Group(); rider.position.set(0, 1.9, 0.1); this.pivot.add(rider); this.rider = rider;
    this.H = humanoid(rider, { robe, skin, armor: lam(0x3a3a7a), hair: lam(0x1a1a1a), height: 2 });
    if (this.H.legL) { this.H.legL.rotation.z = 0.9; this.H.legR.rotation.z = -0.9; this.H.legL.position.y += 0.3; this.H.legR.position.y += 0.3; }
    this.eye3 = mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd34a }), this.H.head, 0, 0.1, 0.19); this.eye3.scale.set(0.6, 1.4, 0.5); // 天眼
    mesh(new THREE.ConeGeometry(0.06, 0.3, 5), lam(0xd8d8d8), this.H.head, 0, -0.22, 0.12).rotation.x = Math.PI + 0.3; // 長鬚
    this.whips = this.H.arms.map((a, i) => { const w = mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.4, 6), gold, a, 0, -1.3, 0.2); w.rotation.x = 0.4; return w; });
    this.pivot.scale.setScalar(k);
  }
  animate() {
    const t = this.t, sw = this.swing(), fall = this.fall(), walk = this.act === 'walk' || this.act === 'run' ? t * (this.act === 'run' ? 10 : 6) : 0;
    this.qilin.position.y = 1.4 + (walk ? Math.abs(Math.sin(walk)) * 0.15 : Math.sin(t * 1.5) * 0.03) + sw * 0.4 - fall * 0.8; this.qilin.rotation.x = -sw * 0.25; this.qilin.rotation.z = fall * 1.2;
    this.legs.forEach((l, i) => { l.rotation.x = walk ? Math.sin(walk + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : i < 2 ? -sw * 0.8 : 0; });
    this.qhead.rotation.x = Math.sin(t * 2) * 0.05 - sw * 0.2;
    this.rider.position.y = this.qilin.position.y + 0.5; this.rider.rotation.z = fall * 1.2;
    this.H.arms[0].rotation.x = -0.5 - sw * 2.0; this.H.arms[1].rotation.x = -0.5 - Math.sin(Math.min(1, this.actT * 1.3) * Math.PI + 0.6) * (this.act === 'attack' ? 2 : 0);
    this.flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 12 + i) * 0.3; });
    this.eye3.material.color.setHex(this.rage >= 2 ? 0xff3a3a : 0xffd34a); this.eye3.scale.y = this.rage >= 2 ? 2 : 1.4;
  }
}

export class SisterView extends ProcView {
  constructor(height = 2.8, T = {}) {
    super(); const k = height / 2.8, c = col(T.vcol, 0x7ab8ff);
    const robe = lam(c, (c & 0x2a2a2a)), skin = lam(0xf0d8c0), hair = lam(0x1a1a1a), gold = lam(0xe0c060, 0x201000), ribbon = new THREE.MeshLambertMaterial({ color: 0xfff0f8, side: THREE.DoubleSide, emissive: 0x222222 });
    this.body = new THREE.Group(); this.pivot.add(this.body);
    this.H = humanoid(this.body, { robe, skin, hair, height: 2.6, dress: true });
    for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.12, 8, 6), hair, this.H.head, s * 0.16, 0.18, -0.05); // 雙髻
    mesh(new THREE.TorusGeometry(0.1, 0.02, 4, 10), gold, this.H.head, 0, 0.26, 0).rotation.x = Math.PI / 2;
    // 飄帶（環繞身後）
    this.ribbons = []; for (const s of [-1, 1]) { const r = mesh(new THREE.PlaneGeometry(0.18, 2.6, 1, 8), ribbon, this.body, s * 0.6, 1.6, -0.3); this.ribbons.push([r, s, r.geometry.attributes.position.array.slice()]); }
    // 浮空法寶
    const w = this.weapon = new THREE.Group(); w.position.set(0, 3.0, 0.6); this.body.add(w);
    if (T.weapon === 'scissors') { for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(0.12, 1.4, 0.05), gold, w, 0, 0, 0); b.rotation.z = s * 0.5; mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 12), gold, b, 0, -0.75, 0); } }
    else if (T.weapon === 'dou') { mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.5, 12, 1, true), gold, w); mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 12), gold, w, 0, -0.25, 0); mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 12), glow(c, 0.7), w, 0, 0.2, 0); }
    else { mesh(new THREE.SphereGeometry(0.32, 14, 12), glow(c, 0.85), w); mesh(new THREE.TorusGeometry(0.5, 0.03, 4, 24), gold, w).rotation.x = Math.PI / 2; }
    this.wglow = mesh(new THREE.SphereGeometry(0.7, 12, 10), glow(c, 0.25), w);
    this.pivot.scale.setScalar(k);
  }
  animate() {
    const t = this.t, sw = this.swing(), fall = this.fall();
    this.body.position.y = 0.25 + Math.sin(t * 1.6) * 0.15 - fall * 0.4; this.body.rotation.x = -fall * 1.3;
    this.H.arms[0].rotation.x = -0.3 - sw * 1.6; this.H.arms[1].rotation.x = -0.3 - sw * 2.2; this.H.arms[1].rotation.z = 0.3 + sw * 0.4;
    this.weapon.position.set(Math.sin(t * 1.2) * 0.3, 3.0 + Math.sin(t * 2) * 0.15 + sw * 0.6, 0.6 + sw * 1.4); this.weapon.rotation.y = t * 1.5 * (1 + sw * 4);
    this.wglow.scale.setScalar(1 + sw * 0.8 + (this.rage >= 2 ? 0.3 : 0) + Math.sin(t * 5) * 0.08);
    for (const [r, s, base] of this.ribbons) { const p = r.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = base[i * 3 + 1]; p.array[i * 3 + 2] = Math.sin(t * 3 + y * 1.6 + s) * 0.25 * (1.3 - y / 2); p.array[i * 3] = base[i * 3] + Math.sin(t * 2 + y) * 0.1 * s; } p.needsUpdate = true; r.rotation.z = s * 0.15; }
  }
}

export class SwordView extends ProcView {
  constructor(height = 4.8, T = {}) {
    super(); const k = height / 4.8, c = col(T.vcol, 0xff4a4a);
    const blade = lam(0xe0e4ec, 0x101418), gold = lam(0xc89a3a, 0x201000), dark = lam(0x2a1a1a);
    this.sw = new THREE.Group(); this.sw.position.y = 2.8; this.pivot.add(this.sw);
    mesh(new THREE.BoxGeometry(0.45, 3.6, 0.1), blade, this.sw, 0, -0.6, 0); const tip = mesh(new THREE.ConeGeometry(0.32, 0.8, 4), blade, this.sw, 0, -2.8, 0); tip.rotation.x = Math.PI; tip.scale.z = 0.3;
    mesh(new THREE.BoxGeometry(0.08, 3.4, 0.12), glow(c, 0.9), this.sw, 0, -0.6, 0); // 血槽發光
    mesh(new THREE.BoxGeometry(1.4, 0.2, 0.3), gold, this.sw, 0, 1.25, 0); mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8), dark, this.sw, 0, 1.85, 0); mesh(new THREE.SphereGeometry(0.16, 8, 6), gold, this.sw, 0, 2.4, 0);
    this.tassel = mesh(new THREE.ConeGeometry(0.12, 0.8, 6), lam(c), this.sw, 0, 2.2, 0); this.tassel.position.set(0.1, 2.0, 0); this.tassel.rotation.x = Math.PI;
    this.aura = mesh(new THREE.BoxGeometry(1.0, 4.6, 0.5), glow(c, 0.18), this.sw, 0, -0.6, 0);
    this.runes = []; for (let i = 0; i < 4; i++) { const r = mesh(new THREE.RingGeometry(0.9, 1.0, 24), glow(c, 0.5), this.pivot, 0, 0.2, 0); r.rotation.x = -Math.PI / 2; this.runes.push(r); }
    this.pivot.scale.setScalar(k);
  }
  animate() {
    const t = this.t, sw = this.swing(), fall = this.fall(), a = this.act;
    this.sw.position.y = 2.8 + Math.sin(t * 1.4) * 0.2 + sw * 1.2 - fall * 2.6; this.sw.rotation.y = t * (a === 'run' || a === 'walk' ? 3 : 0.6) + sw * 6;
    this.sw.rotation.x = sw * -1.2 + fall * 1.4; this.tassel.rotation.z = Math.sin(t * 3) * 0.3;
    this.aura.material.opacity = 0.15 + sw * 0.3 + (this.rage >= 2 ? 0.12 : 0);
    this.runes.forEach((r, i) => { const p = (t * 0.5 + i / 4) % 1; r.scale.setScalar(0.6 + p * 2.6); r.material.opacity = (1 - p) * 0.45 * (1 - fall); });
  }
}

export class TongtianView extends ProcView {
  constructor(height = 5, T = {}) {
    super(); const k = height / 5, c = col(T.vcol, 0x4a3a8a);
    const robe = lam(c, c & 0x1a1a1a), robe2 = lam(0xe8e0d0), skin = lam(0xe8d0b0), gold = lam(0xe0c060, 0x302000), white = lam(0xf0f0f0);
    this.body = new THREE.Group(); this.body.position.y = 0.5; this.pivot.add(this.body);
    mesh(new THREE.ConeGeometry(1.4, 2.6, 16, 1, true), robe, this.body, 0, 1.3, 0); mesh(new THREE.ConeGeometry(1.25, 2.4, 16, 1, true), robe2, this.body, 0, 1.2, 0.06).scale.set(0.4, 1, 0.3);
    mesh(new THREE.CylinderGeometry(0.6, 0.85, 1.4, 12), robe, this.body, 0, 3.0, 0); mesh(new THREE.TorusGeometry(0.7, 0.07, 4, 16), gold, this.body, 0, 2.5, 0).rotation.x = Math.PI / 2;
    const head = this.head = new THREE.Group(); head.position.set(0, 4.0, 0); this.body.add(head);
    mesh(new THREE.SphereGeometry(0.45, 14, 12), skin, head); mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), gold, head, 0, 0.5, -0.05); mesh(new THREE.BoxGeometry(0.9, 0.05, 0.12), gold, head, 0, 0.7, -0.05); // 道冠
    const beard = mesh(new THREE.ConeGeometry(0.25, 1.1, 8), white, head, 0, -0.65, 0.2); beard.rotation.x = Math.PI + 0.15;
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), head, s * 0.16, 0.05, 0.42); e.scale.set(1.4, 0.6, 1); this.eyeM = e.material; }
    this.arms = []; for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.8, 3.4, 0); this.body.add(a); const sl = mesh(new THREE.ConeGeometry(0.45, 1.6, 10, 1, true), robe, a, 0, -0.7, 0.1); sl.rotation.x = Math.PI; mesh(new THREE.SphereGeometry(0.14, 8, 6), skin, a, 0, -1.4, 0.1); this.arms.push(a); }
    // 光環＋環繞飛劍
    this.halo = mesh(new THREE.RingGeometry(1.2, 1.35, 48), glow(0xffe8a0, 0.6), this.body, 0, 4.1, -0.6);
    this.halo2 = mesh(new THREE.RingGeometry(1.5, 1.55, 48), glow(0xffe8a0, 0.35), this.body, 0, 4.1, -0.65);
    this.swords = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); this.body.add(g); mesh(new THREE.BoxGeometry(0.12, 1.4, 0.03), lam(0xe0e4ec, 0x101418), g, 0, 0, 0); mesh(new THREE.BoxGeometry(0.4, 0.07, 0.1), gold, g, 0, 0.7, 0); mesh(new THREE.BoxGeometry(0.2, 1.6, 0.06), glow(RAINBOW[i], 0.4), g); this.swords.push(g); }
    this.cloud = mesh(new THREE.CylinderGeometry(1.8, 1.4, 0.3, 16), glow(0xffffff, 0.25), this.pivot, 0, 0.3, 0); // 腳下祥雲
    this.pivot.scale.setScalar(k);
  }
  animate() {
    const t = this.t, sw = this.swing(), fall = this.fall(), R = this.rage;
    this.body.position.y = 0.5 + Math.sin(t * 1.2) * 0.15 - fall * 1.5; this.body.rotation.x = -fall * 0.9;
    this.arms[0].rotation.x = -0.2 - sw * 1.8; this.arms[1].rotation.x = -0.2 - sw * 1.2; this.arms[1].rotation.z = sw * 0.6;
    this.halo.rotation.z = t * 0.5; this.halo.material.opacity = 0.5 + Math.sin(t * 3) * 0.15 + (R >= 3 ? 0.3 : 0); this.halo.material.color.setHex(R >= 3 ? 0xff6aa0 : R >= 2 ? 0xc8a0ff : 0xffe8a0);
    const sp = 1 + (R - 1) * 0.6, rr = 2.2 + sw * 1.2;
    this.swords.forEach((g, i) => { const a = t * sp + i * Math.PI / 2; g.position.set(Math.cos(a) * rr, 2.8 + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * rr); g.rotation.set(0, -a, R >= 3 ? Math.PI / 2 : 0.3); });
    this.eyeM.color.setHex(R >= 3 ? 0xff3a6a : 0xfff0a0); this.cloud.rotation.y = t * 0.3;
  }
}
