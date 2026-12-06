// 程序化 Boss 模型（暫代，之後可換成 GLB）：與 GlbView 相同的最小介面 root／pivot／playAct(act)／update(dt)
// DragonView：東海三太子敖丙（白銀青鱗的東方長龍，身體 S 形擺動、低空盤旋）
// KuiView：雷獸夔（山海經一足雷獸：牛首、單腿跳躍、雷鼓腹、雷光角）
import * as THREE from 'three';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const glow = (c, o = 0.8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });

class ProcView {
  constructor() { this.root = new THREE.Group(); this.pivot = new THREE.Group(); this.root.add(this.pivot); this.act = 'idle'; this.actT = 0; this.t = 0; this.ts = 1; this.isProc = true; }
  playAct(act, o = {}) { const key = o.key ?? act; if (key !== this.key) { this.key = key; this.act = act; this.actT = 0; } this.ts = o.ts ?? 1; }
  update(dt) { this.t += dt; this.actT += dt * this.ts; this.animate(dt); }
}

export class DragonView extends ProcView {
  constructor(height = 3) {
    super(); this.H = height; this.N = 24; this.segs = [];
    const scale = lam(0xe8eef4, 0x101820), belly = lam(0xf2e6c8), blue = lam(0x5aa0d8, 0x0a1a30), gold = lam(0xe8c860, 0x2a1a00);
    // 頭
    const head = this.head = new THREE.Group(); this.pivot.add(head);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 1.5), scale); head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 1.0), scale); snout.position.set(0, -0.1, 1.1); head.add(snout);
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.35, 0.5); head.add(this.jaw);
    const jawM = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 1.4), belly); jawM.position.z = 0.6; this.jaw.add(jawM);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7af0ff })); eye.position.set(s * 0.42, 0.18, 0.55); head.add(eye);
      const horn = new THREE.Group(); horn.position.set(s * 0.3, 0.4, -0.3); head.add(horn); // 鹿角
      const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.3, 6), gold); h1.position.y = 0.6; h1.rotation.set(-0.6, 0, -s * 0.35); horn.add(h1);
      const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 5), gold); h2.position.set(-s * 0.1, 0.9, 0.25); h2.rotation.set(0.5, 0, s * 0.4); horn.add(h2);
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 1.8, 4), gold); wh.position.set(s * 0.45, -0.15, 1.3); wh.rotation.set(1.3, 0, s * 0.9); head.add(wh); // 龍鬚
      for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 4), blue); f.position.set(s * 0.52, 0.0 - k * 0.12, -0.4 - k * 0.2); f.rotation.z = -s * 1.3; head.add(f); }
    }
    const mane = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.2, 5), blue); mane.position.set(0, 0.45, -0.7); mane.rotation.x = -1.2; head.add(mane);
    // 身體節段（漸細）＋背鰭＋腹甲；四隻小爪
    for (let i = 0; i < this.N; i++) {
      const r = 0.55 * (1 - i / (this.N + 4)) + 0.12, g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), scale); b.scale.set(1, 0.95, 1.5); g.add(b);
      const bl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 8, 6), belly); bl.position.y = -r * 0.35; bl.scale.set(0.9, 0.5, 1.4); g.add(bl);
      if (i % 2 === 0) { const fin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.35, r * 1.4, 4), blue); fin.position.y = r * 1.1; fin.rotation.x = -0.5; g.add(fin); }
      if (i === 3 || i === 12) for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.9, 5), scale); leg.position.set(s * r * 1.1, -r * 0.8, 0.1); leg.rotation.z = s * 0.7; g.add(leg); const cl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 4), gold); cl.position.set(s * r * 1.5, -r * 1.25, 0.2); g.add(cl); }
      this.pivot.add(g); this.segs.push(g);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 4), blue); tail.rotation.x = -Math.PI / 2; this.segs[this.N - 1].add(tail); tail.position.z = -0.8;
    this.pearl = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), glow(0x9ff0ff, 0.9)); this.pivot.add(this.pearl); // 龍珠
    const k = height / 3; this.pivot.scale.setScalar(k);
  }
  animate(dt) {
    const a = this.act, t = this.t, fast = a === 'run' || a === 'walk' ? 1.6 : 1;
    let hover = 2.2 + Math.sin(t * 1.4) * 0.25, lunge = 0, jaw = 0.05, sink = 0, recoil = 0;
    if (a === 'attack') { const k = Math.min(1, this.actT * 1.4); lunge = Math.sin(k * Math.PI) * 1.6; jaw = 0.1 + Math.sin(k * Math.PI) * 0.6; hover -= Math.sin(k * Math.PI) * 0.9; }
    else if (a === 'hurt') recoil = Math.max(0, 1 - this.actT * 2) * 0.8;
    else if (a === 'death') sink = Math.min(1, this.actT * 0.5);
    const hy = hover * (1 - sink) + sink * -2;
    this.head.position.set(0, hy, lunge - recoil); this.head.rotation.x = -recoil * 0.5 + (a === 'attack' ? 0.25 : 0); this.jaw.rotation.x = jaw;
    let prev = this.head.position.clone();
    for (let i = 0; i < this.N; i++) {
      const p = new THREE.Vector3(Math.sin(t * 2.2 * fast - i * 0.42) * (0.4 + i * 0.07), hy - 0.4 + Math.sin(t * 1.6 - i * 0.33) * 0.7 - Math.max(0, i - 10) * 0.05, -1.1 - i * 0.82 + lunge * Math.max(0, 1 - i / 6));
      if (sink) p.y = p.y * (1 - sink) - sink * 2.5;
      const s = this.segs[i]; s.position.copy(p); s.lookAt(prev.x, prev.y, prev.z); s.rotateY(Math.PI); prev = p;
    }
    this.pearl.position.set(Math.sin(t * 2) * 1.2, hy + 1.6, 1.4 + Math.cos(t * 2) * 0.8);
  }
}

export class KuiView extends ProcView {
  constructor(height = 4.2) {
    super(); const k = height / 4.2;
    const hide = lam(0x3a4a5e, 0x05080c), dark = lam(0x242c38), horn = lam(0xd8d0b0), bolt = glow(0xfff36a, 0.9), rune = glow(0x9fd8ff, 0.85);
    const body = this.body = new THREE.Group(); body.position.y = 2.4; this.pivot.add(body);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), hide); torso.scale.set(1.15, 0.95, 1.4); body.add(torso);
    const drum = this.drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 20), lam(0xc8b080)); drum.rotation.x = Math.PI / 2; drum.position.set(0, -0.15, 1.15); body.add(drum); // 雷鼓腹
    this.rune = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.6, 20), rune); this.rune.position.set(0, -0.15, 1.31); body.add(this.rune);
    const head = this.head = new THREE.Group(); head.position.set(0, 0.55, 1.55); body.add(head);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), hide); head.add(skull);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.6), dark); muzzle.position.set(0, -0.2, 0.65); head.add(muzzle);
    this.horns = [];
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 6), horn); h.position.set(s * 0.6, 0.55, -0.1); h.rotation.set(-0.4, 0, -s * 0.9); head.add(h);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), bolt); b.position.copy(h.position); b.rotation.copy(h.rotation); b.scale.set(1.5, 1.1, 1.5); head.add(b); this.horns.push(b);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff36a })); eye.position.set(s * 0.32, 0.12, 0.51); head.add(eye);
    }
    // 單腿（粗壯、蹄）
    const leg = this.leg = new THREE.Group(); leg.position.set(0, -0.9, 0); body.add(leg);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 1.3, 10), hide); thigh.position.y = -0.4; leg.add(thigh);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.35, 10), dark); hoof.position.y = -1.15; leg.add(hoof);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.2, 6), dark); tail.position.set(0, 0.3, -1.7); tail.rotation.x = -2.2; body.add(tail);
    this.arcs = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 4), bolt); body.add(m); this.arcs.push(m); } // 環繞電弧
    this.pivot.scale.setScalar(k);
  }
  animate(dt) {
    const a = this.act, t = this.t; let hop = 0, tilt = 0, rear = 0, fall = 0;
    if (a === 'walk' || a === 'run') { const ph = (t * (a === 'run' ? 3.2 : 2.2)) % 1; hop = Math.sin(ph * Math.PI) * 0.7; tilt = Math.sin(ph * Math.PI * 2) * 0.08; }
    else if (a === 'attack') { const k = Math.min(1, this.actT * 1.2); rear = k < 0.7 ? k / 0.7 : Math.max(0, 1 - (k - 0.7) / 0.15); hop = rear * 0.6; }
    else if (a === 'hurt') tilt = Math.max(0, 1 - this.actT * 2) * -0.25;
    else if (a === 'death') fall = Math.min(1, this.actT * 0.7);
    else hop = Math.abs(Math.sin(t * 1.5)) * 0.08;
    this.body.position.y = 2.4 + hop - fall * 1.6; this.body.rotation.x = -rear * 0.6 + tilt; this.body.rotation.z = fall * 1.3;
    this.leg.rotation.x = rear * 0.4; this.head.rotation.x = rear * 0.3 + Math.sin(t * 2) * 0.04;
    this.rune.material.opacity = 0.6 + Math.sin(t * 6) * 0.3; for (const h of this.horns) h.material.opacity = 0.5 + Math.random() * 0.5;
    this.arcs.forEach((m, i) => { const ang = t * 3 + i * 1.57; m.position.set(Math.cos(ang) * 1.6, Math.sin(t * 5 + i) * 0.6, Math.sin(ang) * 1.9); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); m.visible = Math.random() < 0.7; });
  }
}

// PheasantView：九頭雉雞精（五彩雉雞身、九條蛇頸各一顆雞首、赤冠、長尾翎、雙翼）
export class PheasantView extends ProcView {
  constructor(height = 4.6) {
    super(); const k = height / 4.6;
    const plume = lam(0x8a2a1a, 0x1a0400), breast = lam(0x2a6a5a), gold = lam(0xe0a83a, 0x2a1400), crest = lam(0xe02a2a, 0x300000), beak = lam(0xe8c860), leg = lam(0x8a6a3a), dark = lam(0x2a1a14);
    const body = this.body = new THREE.Group(); body.position.y = 2.2; this.pivot.add(body);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10), plume); torso.scale.set(1.1, 1, 1.5); body.add(torso);
    const br = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8), breast); br.position.set(0, 0.1, 0.7); br.scale.set(1, 1, 0.8); body.add(br);
    // 九首：從胸前扇形伸出的蛇頸
    this.necks = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), a = (i - 4) / 4; g.position.set(a * 0.8, 0.6, 1.0); g.userData = { a, ph: i * 0.7 }; body.add(g);
      const segs = []; for (let s = 0; s < 5; s++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2 - s * 0.012, 8, 6), s % 2 ? breast : gold); g.add(m); segs.push(m); }
      const head = new THREE.Group(); g.add(head);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), i === 4 ? gold : plume));
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 5), beak); bk.rotation.x = Math.PI / 2; bk.position.z = 0.3; head.add(bk);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.3), crest); cr.position.set(0, 0.22, 0); head.add(cr);
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a })); e.position.set(s * 0.15, 0.06, 0.12); head.add(e); }
      this.necks.push({ g, segs, head });
    }
    // 雙翼
    this.wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(s * 1.1, 0.5, 0); body.add(w);
      for (let f = 0; f < 5; f++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4 - f * 0.25, 0.08, 0.55), f % 2 ? plume : gold); m.position.set(s * (1.1 - f * 0.08), -f * 0.12, -f * 0.42); m.rotation.y = s * f * 0.12; w.add(m); }
      this.wings.push([w, s]);
    }
    // 長尾翎
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.2, -1.6); body.add(this.tail);
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 3.6 - Math.abs(i - 3) * 0.4), i % 2 ? gold : lam(0x3a7a9a)); m.position.set((i - 3) * 0.18, Math.abs(i - 3) * 0.05, -1.6); m.rotation.set(0.35, (i - 3) * 0.1, 0); this.tail.add(m); }
    // 雙腿
    this.legs = [];
    for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.5, -0.8, 0.1); body.add(l); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.4, 6), leg); t.position.y = -0.7; l.add(t); for (let c = -1; c <= 1; c++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 4), dark); cl.position.set(c * 0.15, -1.4, 0.2); cl.rotation.x = Math.PI / 2; l.add(cl); } this.legs.push(l); }
    this.fire = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glow(0xff8a3a, 0.0)); body.add(this.fire);
    this.pivot.scale.setScalar(k);
  }
  animate(dt) {
    const a = this.act, t = this.t; let flap = Math.sin(t * 2) * 0.15, lunge = 0, bob = Math.sin(t * 1.6) * 0.1, fall = 0, walk = 0;
    if (a === 'walk' || a === 'run') walk = t * (a === 'run' ? 9 : 6);
    if (a === 'attack') { const kk = Math.min(1, this.actT * 1.3); flap = Math.sin(kk * Math.PI * 3) * 0.9; lunge = Math.sin(kk * Math.PI); bob += lunge * 0.5; }
    else if (a === 'hurt') bob -= Math.max(0, 1 - this.actT * 2) * 0.4;
    else if (a === 'death') fall = Math.min(1, this.actT * 0.6);
    this.body.position.y = 2.2 + bob - fall * 1.5; this.body.rotation.z = fall * 1.2; this.body.rotation.x = -lunge * 0.2;
    for (const [w, s] of this.wings) w.rotation.z = s * (0.2 + flap) * (1 - fall);
    this.tail.rotation.x = Math.sin(t * 1.3) * 0.1 - lunge * 0.3; this.tail.rotation.y = Math.sin(t * 0.9) * 0.15;
    this.legs.forEach((l, i) => { l.rotation.x = walk ? Math.sin(walk + i * Math.PI) * 0.5 : 0; });
    for (const n of this.necks) {
      const { a: na, ph } = n.g.userData; let p = new THREE.Vector3();
      n.segs.forEach((m, s) => { const u = (s + 1) / 6; p = new THREE.Vector3(na * u * 2.2 + Math.sin(t * 2.4 + ph + s * 0.6) * 0.15 * u, u * (1.6 + Math.abs(na) * 0.5) * (1 - 0.3 * u) + u * 0.6 + Math.sin(t * 1.8 + ph) * 0.1 * u, u * (1.3 + lunge * 1.4)); m.position.copy(p); });
      n.head.position.set(na * 2.4 + Math.sin(t * 2.4 + ph + 3) * 0.2, 1.75 + Math.abs(na) * 0.4 + Math.sin(t * 1.8 + ph) * 0.2, 1.5 + lunge * 1.6); n.head.rotation.set(-0.2 + lunge * 0.4, na * 0.5 + Math.sin(t * 1.4 + ph) * 0.3, 0);
    }
    this.fire.material.opacity = a === 'attack' ? Math.sin(Math.min(1, this.actT * 1.3) * Math.PI) * 0.8 : 0; this.fire.position.set(0, 1.6, 1.8 + lunge); this.fire.scale.setScalar(1 + lunge * 2);
  }
}

// PipaView：玉石琵琶精（飄浮的白玉琵琶＋半透明的女子幻影撥弦、音波環）
export class PipaView extends ProcView {
  constructor(height = 3.4) {
    super(); const k = height / 3.4;
    const jade = lam(0xd8f4e8, 0x0a2a1a), green = lam(0x5ac89a, 0x06301a), wood = lam(0x6a3a2a), gold = lam(0xe0c060, 0x201000), ghost = glow(0xc8fff0, 0.35), str = glow(0xe8fff8, 0.9);
    const inst = this.inst = new THREE.Group(); inst.position.y = 1.9; this.pivot.add(inst);
    const bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 12), jade); bodyM.scale.set(1, 1.3, 0.28); bodyM.position.y = -0.3; inst.add(bodyM);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 10), green); back.scale.set(1, 1.27, 0.3); back.position.set(0, -0.3, -0.06); inst.add(back);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.6, 0.14), wood); neck.position.y = 1.4; inst.add(neck);
    const headM = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.16), wood); headM.position.set(0, 2.35, -0.1); headM.rotation.x = -0.5; inst.add(headM);
    for (let i = 0; i < 4; i++) { const pg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 5), gold); pg.rotation.z = Math.PI / 2; pg.position.set(0, 2.2 + (i % 2) * 0.18, -0.05 - Math.floor(i / 2) * 0.15); inst.add(pg); }
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.05), gold); f.position.set(0, 0.9 + i * 0.25, 0.08); inst.add(f); } // 品
    this.strings = []; for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.0, 3), str); s.position.set((i - 1.5) * 0.06, 0.8, 0.15); inst.add(s); this.strings.push(s); }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.08), gold); bridge.position.set(0, -0.75, 0.14); inst.add(bridge);
    // 女子幻影（頭、長髮、雙臂）
    const fig = this.fig = new THREE.Group(); fig.position.set(0, 2.2, -0.4); this.pivot.add(fig);
    fig.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), ghost));
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 10, 1, true), ghost); hair.position.set(0, -0.6, -0.12); fig.add(hair);
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.2, 12, 1, true), ghost); robe.position.y = -1.4; fig.add(robe);
    this.arms = []; for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 1.1, 5), ghost); a.position.set(s * 0.4, -0.5, 0.35); a.rotation.set(-1.0, 0, s * 0.5); fig.add(a); this.arms.push(a); }
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: 0x3affb0 })); e.position.set(s * 0.09, 0.03, 0.23); fig.add(e); }
    this.waves = []; for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 32), glow(0x9affd8, 0)); w.rotation.x = Math.PI / 2; w.position.y = 1.6; this.pivot.add(w); this.waves.push(w); }
    this.pivot.scale.setScalar(k);
  }
  animate(dt) {
    const a = this.act, t = this.t; let fall = 0, strum = 0.3;
    if (a === 'attack') strum = 2.5; else if (a === 'death') fall = Math.min(1, this.actT * 0.6); else if (a === 'run' || a === 'walk') strum = 0.6;
    this.inst.position.y = 1.9 + Math.sin(t * 1.5) * 0.25 - fall * 1.6; this.inst.rotation.z = 0.35 + Math.sin(t * 0.8) * 0.1 + fall; this.inst.rotation.y = Math.sin(t * 0.6) * 0.3;
    this.fig.position.y = 2.2 + Math.sin(t * 1.5 + 0.5) * 0.25 - fall * 2; this.fig.children.forEach((c) => { if (c.material && c.material.opacity !== undefined && c.material.blending === THREE.AdditiveBlending) c.material.opacity = 0.35 * (1 - fall); });
    this.arms[1].rotation.x = -1.0 + Math.sin(t * 6 * strum) * 0.25 * strum;
    this.strings.forEach((s, i) => { s.position.x = (i - 1.5) * 0.06 + Math.sin(t * 40 + i) * 0.006 * strum; });
    this.waves.forEach((w, i) => { const p = ((t * (a === 'attack' ? 1.4 : 0.6)) + i / 3) % 1; w.scale.setScalar(0.5 + p * 5); w.material.opacity = (1 - p) * (a === 'attack' ? 0.7 : 0.3) * (1 - fall); });
  }
}

// JiuweiView：九尾妖狐・妲己真身（巨大白狐、九條會擺動的尾巴、尾尖狐火；rage 隨階段變強）
export class JiuweiView extends ProcView {
  constructor(height = 5.2) {
    super(); const k = height / 5.2; this.rage = 1;
    const fur = lam(0xf4ece4, 0x1a0a10), fur2 = lam(0xe8c8b8, 0x140608), pink = lam(0xff7ab0, 0x300818), dark = lam(0x2a1a1a);
    const body = this.body = new THREE.Group(); body.position.y = 2.3; this.pivot.add(body);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), fur); torso.scale.set(0.95, 0.9, 1.8); body.add(torso);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), fur2); chest.position.set(0, 0.1, 1.4); body.add(chest);
    const ruff = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.4, 12, 1, true), fur); ruff.rotation.x = Math.PI / 2 + 0.3; ruff.position.set(0, 0.25, 1.6); body.add(ruff); // 頸毛
    const head = this.head = new THREE.Group(); head.position.set(0, 1.0, 2.3); body.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), fur));
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.2, 10), fur); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.15, 0.85); head.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dark); nose.position.set(0, -0.12, 1.45); head.add(nose);
    this.jaw = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.9, 8), fur2); this.jaw.rotation.x = Math.PI / 2; this.jaw.position.set(0, -0.4, 0.75); head.add(this.jaw);
    this.eyes = [];
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 6), fur); ear.position.set(s * 0.4, 0.75, -0.1); ear.rotation.z = -s * 0.3; head.add(ear);
      const ein = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 6), pink); ein.position.set(s * 0.4, 0.72, 0.0); ein.rotation.z = -s * 0.3; head.add(ein);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a7a })); eye.position.set(s * 0.3, 0.15, 0.55); eye.scale.set(1.4, 0.7, 1); head.add(eye); this.eyes.push(eye);
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.02), new THREE.MeshBasicMaterial({ color: 0xff4a8a })); mark.position.set(s * 0.18, 0.4, 0.62); mark.rotation.z = s * 0.4; head.add(mark); // 額紋
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd34a })); gem.position.set(0, 0.45, 0.65); head.add(gem);
    this.legs = [];
    for (const [x, z] of [[-0.6, 1.2], [0.6, 1.2], [-0.6, -1.2], [0.6, -1.2]]) { const l = new THREE.Group(); l.position.set(x, -0.6, z); body.add(l); const u = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 1.6, 8), fur); u.position.y = -0.7; l.add(u); const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), fur2); p.position.set(0, -1.5, 0.1); p.scale.set(1, 0.6, 1.3); l.add(p); this.legs.push(l); }
    // 九尾：每條 8 節，尾尖狐火
    this.tails = []; this.tips = [];
    const tipMat = glow(0xff5aa0, 0.85), flameMat = glow(0xffc0e0, 0.55);
    for (let i = 0; i < 9; i++) {
      const root = new THREE.Group(); root.position.set(0, 0.4, -1.9); body.add(root); const segs = [];
      for (let s = 0; s < 8; s++) { const r = 0.42 - s * 0.025 + (s > 4 ? 0.06 : 0); const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), s > 5 ? fur2 : fur); m.scale.set(1, 1, 1.5); root.add(m); segs.push(m); }
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), tipMat); root.add(tip); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 8, 1, true), flameMat); tip.add(fl); fl.position.y = 0.45;
      this.tails.push({ root, segs, tip, fl, a: (i - 4) / 4, ph: i * 0.9 }); this.tips.push(tip);
    }
    this.pivot.scale.setScalar(k);
  }
  animate(dt) {
    const a = this.act, t = this.t, R = this.rage; let lunge = 0, fall = 0, rear = 0, walk = 0, bob = Math.sin(t * 1.2) * 0.06;
    if (a === 'walk' || a === 'run') walk = t * (a === 'run' ? 8 : 5);
    if (a === 'attack') { const kk = Math.min(1, this.actT * 1.3); rear = kk < 0.6 ? kk / 0.6 : Math.max(0, 1 - (kk - 0.6) / 0.25); lunge = Math.sin(kk * Math.PI); }
    else if (a === 'hurt') bob -= Math.max(0, 1 - this.actT * 2) * 0.3;
    else if (a === 'death') fall = Math.min(1, this.actT * 0.5);
    this.body.position.y = 2.3 + bob + rear * 0.6 - fall * 1.5; this.body.rotation.x = -rear * 0.35; this.body.rotation.z = fall * 1.25; this.body.position.z = lunge * 0.8;
    this.head.rotation.x = rear * 0.3 - lunge * 0.2; this.head.rotation.y = Math.sin(t * 0.7) * 0.15; this.jaw.rotation.x = Math.PI / 2 + lunge * 0.5;
    this.legs.forEach((l, i) => { l.rotation.x = walk ? Math.sin(walk + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 : (i < 2 ? -rear * 0.8 : 0); });
    const spd = 1 + (R - 1) * 0.5, amp = 1 + (R - 1) * 0.25;
    for (const T of this.tails) {
      let p = new THREE.Vector3();
      T.segs.forEach((m, s) => { const u = s / 7; p = new THREE.Vector3(T.a * u * 3.2 * amp + Math.sin(t * 2 * spd + T.ph + s * 0.5) * 0.35 * u, u * (2.6 + Math.abs(T.a) * -0.8) + Math.sin(t * 1.6 * spd + T.ph + s * 0.4) * 0.3 * u, -u * 2.6 + Math.cos(t * 1.4 + T.ph) * 0.3 * u); if (fall) p.y *= 1 - fall; m.position.copy(p); });
      T.tip.position.copy(p).add(new THREE.Vector3(T.a * 0.4, 0.4, -0.3));
      T.fl.scale.set(1, 0.8 + Math.sin(t * 12 + T.ph) * 0.25 + (R - 1) * 0.4, 1); T.tip.material.color.setHex(R >= 3 ? 0xc88aff : 0xff5aa0); T.tip.material.opacity = 0.7 + Math.sin(t * 6 + T.ph) * 0.15;
    }
    for (const e of this.eyes) e.material.color.setHex(R >= 3 ? 0xd8a0ff : R >= 2 ? 0xff1a4a : 0xff3a7a);
  }
}
