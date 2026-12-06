// 機械楊戩（神化形態）程序化模型：白金藍機械神將、額頭天眼、三尖兩刃刀、背部機械光翼、仙氣彩帶
// 骨架節點與人形相同（root/body/hips/torso/head/aL/aR/lL/lR/spear），共用同一套程序動畫；另有光翼、彩帶、光環的額外動畫。
// 以人形比例建模（髖 0.95），外部再整體放大成約 5 公尺。
import * as THREE from 'three';

const std = (c, e = 0x000000, ei = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e, emissiveIntensity: ei });
const glow = (c, o = 0.7) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

export function buildDivineModel() {
  const white = std(0xeef2f8), plat = std(0xc9d2de), blue = std(0x2f5fc0, 0x0a2050, 0.6), dark = std(0x2a3240), gold = std(0xe0b24a, 0x5a3a00, 0.5);
  const eyeGold = new THREE.MeshBasicMaterial({ color: 0xffd36a }), visor = new THREE.MeshBasicMaterial({ color: 0x7fe0ff });
  const M = (g, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); (p || null)?.add(o); return o; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  // 胸甲：上寬下窄、藍色核心、金邊
  M(new THREE.BoxGeometry(0.62, 0.42, 0.36), white, 0, 0.42, 0, torso);
  M(new THREE.BoxGeometry(0.46, 0.28, 0.3), plat, 0, 0.12, 0, torso);
  M(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 6).rotateX(Math.PI / 2), blue, 0, 0.42, 0.19, torso);
  M(new THREE.BoxGeometry(0.64, 0.05, 0.38), gold, 0, 0.22, 0, torso);
  M(new THREE.BoxGeometry(0.26, 0.5, 0.06), blue, 0, 0.3, -0.2, torso); // 背部動力核心
  // 腰甲／前後裙甲
  M(new THREE.BoxGeometry(0.44, 0.12, 0.3), dark, 0, -0.02, 0, hips);
  for (const [x, z, ry] of [[-0.16, 0.17, 0.15], [0.16, 0.17, -0.15], [0, -0.18, 0], [-0.25, 0, 0], [0.25, 0, 0]]) { const p = M(new THREE.BoxGeometry(z ? 0.2 : 0.06, 0.34, z ? 0.04 : 0.24), white, x, -0.22, z, hips); p.rotation.y = ry; p.rotation.x = z > 0 ? -0.12 : z < 0 ? 0.12 : 0; }
  // 頭盔：面甲藍光、金色 V 角、額頭天眼
  const head = new THREE.Group(); head.position.y = 0.82; torso.add(head);
  M(new THREE.BoxGeometry(0.24, 0.26, 0.26), white, 0, 0, 0, head);
  M(new THREE.BoxGeometry(0.2, 0.05, 0.02), visor, 0, -0.01, 0.135, head);
  M(new THREE.BoxGeometry(0.1, 0.08, 0.22), plat, 0, 0.16, -0.02, head); // 冠
  for (const s of [-1, 1]) { const h = M(new THREE.BoxGeometry(0.03, 0.3, 0.04), gold, s * 0.1, 0.22, 0.1, head); h.rotation.z = -s * 0.75; }
  const eye = M(new THREE.OctahedronGeometry(0.035), eyeGold, 0, 0.08, 0.135, head); eye.scale.set(0.6, 1.4, 0.6);
  const eyeGlow = M(new THREE.SphereGeometry(0.07, 8, 6), glow(0xffd36a, 0.5), 0, 0.08, 0.14, head);
  // 手臂：肩甲（大）、上臂、前臂護甲、拳套
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(0.4 * side, 0.55, 0); torso.add(sh);
    const pad = M(new THREE.BoxGeometry(0.26, 0.16, 0.3), white, 0.04 * side, 0.03, 0, sh); pad.rotation.z = -side * 0.35;
    M(new THREE.BoxGeometry(0.27, 0.03, 0.31), gold, 0.04 * side, 0.12, 0, sh).rotation.z = -side * 0.35;
    M(new THREE.CylinderGeometry(0.07, 0.065, 0.32, 6), dark, 0, -0.2, 0, sh);
    M(new THREE.BoxGeometry(0.15, 0.3, 0.15), white, 0, -0.5, 0, sh);
    M(new THREE.BoxGeometry(0.16, 0.05, 0.16), blue, 0, -0.38, 0, sh);
    const hand = new THREE.Group(); hand.position.y = -0.68; sh.add(hand);
    M(new THREE.BoxGeometry(0.11, 0.1, 0.11), plat, 0, 0, 0, hand);
    return { sh, hand };
  };
  const aL = arm(-1), aR = arm(1);
  // 腿：大腿、膝甲、小腿護甲、腳
  const leg = (side) => {
    const g = new THREE.Group(); g.position.set(0.15 * side, -0.05, 0); hips.add(g);
    M(new THREE.BoxGeometry(0.16, 0.42, 0.18), plat, 0, -0.22, 0, g);
    M(new THREE.BoxGeometry(0.15, 0.12, 0.08), gold, 0, -0.46, 0.08, g);
    M(new THREE.BoxGeometry(0.17, 0.42, 0.2), white, 0, -0.68, 0, g);
    M(new THREE.BoxGeometry(0.18, 0.08, 0.32), dark, 0, -0.88, 0.05, g);
    return g;
  };
  const lL = leg(-1), lR = leg(1);
  // 三尖兩刃刀（發光刃）
  const spear = new THREE.Group(); aR.hand.add(spear);
  M(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), dark, 0, -0.7, 0, spear);
  const tip = -1.95;
  M(new THREE.ConeGeometry(0.07, 0.55, 4), std(0xeaf6ff, 0x3a8aff, 0.8), 0, tip - 0.27, 0, spear).rotation.x = Math.PI;
  for (const s of [-1, 1]) { const b = M(new THREE.ConeGeometry(0.045, 0.32, 4), std(0xeaf6ff, 0x3a8aff, 0.8), s * 0.11, tip - 0.1, 0, spear); b.rotation.set(Math.PI, 0, s * 0.35); }
  M(new THREE.BoxGeometry(0.3, 0.05, 0.07), gold, 0, tip + 0.04, 0, spear);
  M(new THREE.ConeGeometry(0.16, 0.7, 8), glow(0x8fd0ff, 0.35), 0, tip - 0.25, 0, spear).rotation.x = Math.PI;
  // 背部機械光翼：左右各 5 片刃羽（藍光邊）
  const wings = new THREE.Group(); wings.position.set(0, 0.45, -0.22); torso.add(wings);
  const wingL = new THREE.Group(), wingR = new THREE.Group(); wings.add(wingL, wingR);
  for (const [w, s] of [[wingL, -1], [wingR, 1]]) {
    M(new THREE.BoxGeometry(0.1, 0.1, 0.12), plat, s * 0.08, 0, 0, w);
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Group(); f.position.set(s * 0.12, 0, 0); f.rotation.z = s * (-0.55 + i * 0.32); w.add(f);
      const len = 0.75 - Math.abs(i - 1.5) * 0.08;
      M(new THREE.BoxGeometry(0.07, len, 0.02), white, 0, len / 2, 0, f);
      M(new THREE.BoxGeometry(0.025, len * 0.95, 0.03), glow(0x7fe0ff, 0.85), s * 0.04, len / 2, 0, f);
      f.userData.base = f.rotation.z;
    }
  }
  // 仙氣彩帶：兩條飄帶（波浪平面），從肩後垂下
  const ribbons = [];
  for (const s of [-1, 1]) {
    const geo = new THREE.PlaneGeometry(0.08, 1.4, 1, 12); geo.translate(0, -0.7, 0);
    const r = new THREE.Mesh(geo, glow(0xffe3a0, 0.55)); r.position.set(s * 0.3, 0.6, -0.25); torso.add(r);
    r.userData.base = geo.attributes.position.array.slice(); r.userData.side = s; ribbons.push(r);
  }
  // 腳下神光環
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.55, 40), glow(0x8fd0ff, 0.5)); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.02; root.add(aura);
  return { root, body, hips, torso, head, aL, aR, lL, lR, spear, wingL, wingR, ribbons, aura, eyeGlow };
}

// 額外動畫：光翼開合（攻擊／突進時張開）、彩帶飄動、光環旋轉、天眼脈動
export function animateDivineExtras(m, h, dt, t) {
  const open = h.state === 'transform' ? Math.min(1, h.t / 0.8) : (h.state === 'attack' || h.state === 'skill' || h.state === 'dodge') ? 1 : 0.55;
  m._open = (m._open ?? 0) + (open - (m._open ?? 0)) * Math.min(1, dt * 6);
  for (const [w, s] of [[m.wingL, -1], [m.wingR, 1]]) {
    w.rotation.y = s * (0.5 - m._open * 0.4); w.rotation.x = -0.15 + Math.sin(t * 2.2) * 0.05;
    w.children.forEach((f) => { if (f.userData.base !== undefined) f.rotation.z = f.userData.base * (0.45 + m._open * 0.75); });
  }
  for (const r of m.ribbons) {
    const a = r.geometry.attributes.position, b = r.userData.base;
    for (let i = 0; i < a.count; i++) { const y = b[i * 3 + 1]; a.array[i * 3 + 2] = b[i * 3 + 2] - Math.sin(t * 3 + y * 3 + r.userData.side) * 0.12 * (-y) - (h.speedNow || 0) * 0.02 * (-y); a.array[i * 3] = b[i * 3] + Math.sin(t * 2 + y * 4) * 0.05 * (-y); }
    a.needsUpdate = true;
  }
  m.aura.rotation.z += dt * 1.5; m.aura.material.opacity = 0.35 + Math.sin(t * 5) * 0.15;
  m.eyeGlow.scale.setScalar(1 + Math.sin(t * 6) * 0.25);
}
