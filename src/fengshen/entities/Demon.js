// 妖獸：山魈小妖（快、弱）、石甲妖（慢、重擊、範圍、只會被重擊打出硬直）、幽冥鬼火（遠程火球、保持距離）
// 第二關：蝦兵（近戰）、蟹將（重擊範圍）、水母精（遠程飄浮）；第三關：雷狼（快速近戰）、雷靈（鬼火換色）、雷岩傀（石甲妖換色）
// 模型全部程序化暫代（之後可換成 GLB）；AI 依數值決定：有 orb＝遠程、有 aoe＝範圍重擊、其餘近戰
// AI：patrol 巡邏 → chase 追擊 → windup 前搖（地面預警圈）→ recover 收招；hurt 受擊硬直；return 離家太遠返回並回血；dead 死亡
import * as THREE from 'three';
import { FS_ENEMIES, FS_ACTIVE_RANGE, FS_FX, hex } from '../config.js';
import { updateFrozen } from './Freeze.js';

const lam = (c, e) => new THREE.MeshLambertMaterial({ color: c, emissive: e || 0x000000 });
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
let NID = 1;

function buildModel(type0, T) {
  const type = T.base || type0; // 精英怪沿用基本型模型（放大、換色）
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const parts = {};
  const M = (geo, mat, x = 0, y = 0, z = 0, parent = body) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); parent.add(o); return o; };
  const add = (c, o = 0.5) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
  if (type === 'imp') {
    // 山魈小妖：駝背、戴紅白鬼面、長臂利爪、彎角、尾巴、腰布
    const skin = lam(T.color), dark = lam(0x2e3a22), horn = lam(0xe8dcc0), mask = lam(0xf2ece0), red = lam(0xc0302a), cloth = lam(0x7a4a2a);
    const torso = M(new THREE.SphereGeometry(0.4, 10, 8), skin, 0, 0.78, -0.05); torso.scale.set(1, 1.05, 0.95); torso.rotation.x = 0.35;
    M(new THREE.CylinderGeometry(0.3, 0.36, 0.22, 8), cloth, 0, 0.42, 0);
    const head = new THREE.Group(); head.position.set(0, 1.18, 0.16); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.26, 10, 8), skin, 0, 0, 0, head);
    const face = M(new THREE.CylinderGeometry(0.22, 0.2, 0.05, 12).rotateX(Math.PI / 2), mask, 0, -0.01, 0.2, head);
    for (const s of [-1, 1]) {
      M(new THREE.BoxGeometry(0.035, 0.18, 0.02), red, s * 0.11, 0.02, 0.23, head);
      const e = M(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffe14a }), s * 0.07, 0.04, 0.235, head);
      const h = M(new THREE.ConeGeometry(0.05, 0.32, 5), horn, s * 0.15, 0.24, -0.02, head); h.rotation.set(-0.5, 0, -s * 0.6);
      const ear = M(new THREE.ConeGeometry(0.05, 0.18, 4), skin, s * 0.25, 0.02, -0.02, head); ear.rotation.z = -s * 1.3;
    }
    M(new THREE.BoxGeometry(0.12, 0.03, 0.02), red, 0, -0.1, 0.23, head); // 嘴紋
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      a.position.set(s * 0.38, 0.98, 0.05); body.add(a);
      M(new THREE.CylinderGeometry(0.065, 0.05, 0.42, 5), skin, 0, -0.2, 0, a);
      M(new THREE.CylinderGeometry(0.05, 0.045, 0.4, 5), skin, 0, -0.55, 0.06, a).rotation.x = -0.2;
      for (let k = -1; k <= 1; k++) { const c = M(new THREE.ConeGeometry(0.025, 0.14, 4), horn, k * 0.035, -0.8, 0.1, a); c.rotation.x = Math.PI - 0.4; }
    }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.17, 0.42, 0); body.add(l); M(new THREE.CylinderGeometry(0.085, 0.06, 0.4, 5), dark, 0, -0.2, 0, l); M(new THREE.BoxGeometry(0.12, 0.05, 0.2), dark, 0, -0.4, 0.05, l); }
    const tail = new THREE.Group(); tail.position.set(0, 0.5, -0.3); body.add(tail); parts.tail = tail;
    for (let k = 0; k < 4; k++) { const sgm = M(new THREE.CylinderGeometry(0.045 - k * 0.008, 0.05 - k * 0.008, 0.22, 5), skin, 0, 0.06 * k, -0.18 * k, tail); sgm.rotation.x = 1.0 + k * 0.25; }
  } else if (type === 'brute') {
    // 石甲妖：巨岩身軀、熔岩符紋裂縫、苔蘚、巨拳、柱狀雙腿
    const rock = lam(T.color), rock2 = lam(0x6f665c), moss = lam(0x4f6a3a), lava = new THREE.MeshBasicMaterial({ color: T.accent || 0xff7a2a });
    const torso = M(new THREE.DodecahedronGeometry(0.95, 0), rock, 0, 1.6, 0); torso.scale.set(1.2, 1.0, 0.9);
    M(new THREE.DodecahedronGeometry(0.55, 0), rock2, 0, 1.05, 0).scale.set(1.2, 0.7, 1);
    for (const [x, y, rz] of [[0.2, 1.75, 0.6], [-0.3, 1.5, -0.4], [0.05, 1.3, 1.2], [0.35, 1.35, -0.2]]) { const c = M(new THREE.BoxGeometry(0.42, 0.05, 0.05), lava, x, y, 0.78); c.rotation.z = rz; }
    M(new THREE.CircleGeometry(0.16, 6), lava, 0, 1.6, 0.83); // 胸口核心
    const head = M(new THREE.DodecahedronGeometry(0.38, 0), rock, 0, 2.5, 0.25); parts.head = head;
    M(new THREE.BoxGeometry(0.36, 0.07, 0.05), lava, 0, 2.52, 0.57);
    M(new THREE.DodecahedronGeometry(0.5, 0), moss, 0, 2.25, -0.15).scale.set(1.5, 0.35, 1.1);
    for (const s of [-1, 1]) M(new THREE.DodecahedronGeometry(0.42, 0), rock2, s * 1.05, 2.15, 0).scale.set(1, 0.8, 1);
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      a.position.set(s * 1.2, 2.0, 0); body.add(a);
      M(new THREE.DodecahedronGeometry(0.36, 0), rock, 0, -0.45, 0, a);
      const fist = M(new THREE.DodecahedronGeometry(0.55, 0), rock2, 0, -1.2, 0.05, a);
      M(new THREE.BoxGeometry(0.3, 0.04, 0.04), lava, 0, -1.2, 0.55, a);
    }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.5, 0.85, 0); body.add(l); M(new THREE.BoxGeometry(0.5, 0.8, 0.55), rock, 0, -0.42, 0, l); M(new THREE.BoxGeometry(0.6, 0.15, 0.7), rock2, 0, -0.8, 0.05, l); }
  } else if (type === 'shrimp') {
    // 蝦兵：彎身分節甲殼、長觸鬚、三叉戟
    const shell = lam(T.color), pale = lam(0xf0b890), dark = lam(0x5a2a1a), steel = lam(0xd8dde4), eyeM = new THREE.MeshBasicMaterial({ color: 0x101010 });
    for (let k = 0; k < 5; k++) { const sg = M(new THREE.SphereGeometry(0.3 - k * 0.025, 10, 8), shell, 0, 1.1 - k * 0.17, -0.05 - k * 0.07); sg.scale.set(1, 0.7, 1.15); }
    const head = new THREE.Group(); head.position.set(0, 1.32, 0.12); body.add(head); parts.head = head;
    M(new THREE.ConeGeometry(0.22, 0.6, 8).rotateX(Math.PI / 2), shell, 0, 0, 0.18, head);
    M(new THREE.ConeGeometry(0.04, 0.4, 4), shell, 0, 0.1, 0.55, head).rotation.x = Math.PI / 2 - 0.3; // 額角
    for (const s of [-1, 1]) {
      M(new THREE.SphereGeometry(0.05, 6, 4), eyeM, s * 0.12, 0.1, 0.25, head);
      const an = M(new THREE.CylinderGeometry(0.012, 0.006, 1.4, 4), pale, s * 0.1, 0.45, 0.2, head); an.rotation.set(-0.9, 0, -s * 0.4);
    }
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) { a.position.set(s * 0.3, 1.05, 0.1); body.add(a); M(new THREE.CylinderGeometry(0.05, 0.04, 0.5, 5), pale, 0, -0.25, 0, a); }
    const fork = new THREE.Group(); fork.position.set(0, -0.5, 0.05); parts.armR.add(fork); // 三叉戟
    M(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 5), dark, 0, 0.3, 0, fork).rotation.x = 0;
    for (const x of [-0.1, 0, 0.1]) M(new THREE.ConeGeometry(0.03, 0.28, 4), steel, x, 1.35, 0, fork);
    M(new THREE.BoxGeometry(0.26, 0.04, 0.04), steel, 0, 1.2, 0, fork);
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.14, 0.55, -0.1); body.add(l); M(new THREE.CylinderGeometry(0.06, 0.04, 0.55, 5), pale, 0, -0.27, 0, l); }
    const tail = new THREE.Group(); tail.position.set(0, 0.55, -0.42); body.add(tail); parts.tail = tail;
    for (const s of [-1, 0, 1]) { const f = M(new THREE.ConeGeometry(0.1, 0.32, 4), shell, s * 0.1, 0, -0.1, tail); f.rotation.x = -1.9; }
  } else if (type === 'crab') {
    // 蟹將：寬甲殼、巨鉗、六足、眼柄
    const shell = lam(T.color), under = lam(0xe8c0a0), dark = lam(0x5a1a12), eyeM = new THREE.MeshBasicMaterial({ color: 0x101010 });
    const carap = M(new THREE.SphereGeometry(1.0, 14, 10), shell, 0, 1.35, 0); carap.scale.set(1.45, 0.55, 1.0);
    M(new THREE.SphereGeometry(0.95, 12, 8), under, 0, 1.15, 0).scale.set(1.35, 0.35, 0.9);
    for (let k = 0; k < 5; k++) M(new THREE.ConeGeometry(0.1, 0.25, 4), dark, -0.8 + k * 0.4, 1.85, 0.4 - Math.abs(k - 2) * 0.1);
    const head = new THREE.Group(); head.position.set(0, 1.6, 0.85); body.add(head); parts.head = head;
    for (const s of [-1, 1]) { M(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 5), shell, s * 0.25, 0.15, 0, head); M(new THREE.SphereGeometry(0.08, 6, 5), eyeM, s * 0.25, 0.35, 0.02, head); }
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) {
      a.position.set(s * 1.25, 1.5, 0.5); body.add(a);
      M(new THREE.CylinderGeometry(0.16, 0.13, 0.8, 6), shell, 0, -0.3, 0.2, a).rotation.x = -0.6;
      const claw = M(new THREE.SphereGeometry(0.42, 10, 8), shell, 0, -0.55, 0.75, a); claw.scale.set(0.8, 0.7, 1.3);
      M(new THREE.ConeGeometry(0.15, 0.6, 5), shell, 0, -0.35, 1.25, a).rotation.x = Math.PI / 2 + 0.3;
      M(new THREE.ConeGeometry(0.12, 0.5, 5), under, 0, -0.75, 1.2, a).rotation.x = Math.PI / 2 - 0.3;
    }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 1.1, 1.25, 0); body.add(l); for (let k = -1; k <= 1; k++) { const lg = M(new THREE.CylinderGeometry(0.07, 0.04, 1.4, 5), shell, s * 0.4, -0.55, k * 0.45, l); lg.rotation.z = s * 0.7; } }
  } else if (type === 'jelly') {
    // 水母精：半透明發光傘、觸手、隱約的臉
    const bell = M(new THREE.SphereGeometry(0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), add(T.color, 0.55), 0, 1.5, 0); parts.halo = bell;
    M(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), add(0xe8f8ff, 0.4), 0, 1.5, 0);
    const core = M(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe8fbff }), 0, 1.65, 0);
    const darkM = new THREE.MeshBasicMaterial({ color: 0x0a2a4a }); for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.06, 6, 4), darkM, s * 0.16, 1.7, 0.5);
    const tent = new THREE.Group(); tent.position.y = 1.5; body.add(tent); parts.tentacles = tent;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, t = M(new THREE.CylinderGeometry(0.03, 0.008, 1.2 + (k % 3) * 0.3, 4), add(T.color, 0.5), Math.cos(a) * 0.4, -0.6, Math.sin(a) * 0.4, tent); t.userData.a = a; }
    parts.core = core; parts.orbit = new THREE.Group(); body.add(parts.orbit); parts.flames = [];
  } else if (type === 'wolf') {
    // 雷狼：低伏狼身、鬃毛電光、黃眼
    const fur = lam(T.color), dark = lam(0x1a2230), boltM = new THREE.MeshBasicMaterial({ color: T.accent || 0x9fe8ff }), eyeM = new THREE.MeshBasicMaterial({ color: T.eye || 0xfff36a });
    const torso = M(new THREE.SphereGeometry(0.45, 12, 8), fur, 0, 0.8, 0); torso.scale.set(0.9, 0.85, 1.7);
    const head = new THREE.Group(); head.position.set(0, 1.0, 0.8); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.28, 10, 8), fur, 0, 0, 0, head); M(new THREE.ConeGeometry(0.16, 0.45, 6).rotateX(Math.PI / 2), dark, 0, -0.06, 0.32, head);
    for (const s of [-1, 1]) { M(new THREE.ConeGeometry(0.08, 0.25, 4), fur, s * 0.14, 0.28, -0.05, head); M(new THREE.SphereGeometry(0.04, 6, 4), eyeM, s * 0.12, 0.05, 0.24, head); }
    for (let k = 0; k < 5; k++) M(new THREE.ConeGeometry(0.05, 0.35, 4), boltM, 0, 1.2 - k * 0.02, 0.45 - k * 0.22).rotation.x = -0.4; // 背脊電光
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group(); parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [l, x, z] of [[parts.legL, -0.22, -0.5], [parts.legR, 0.22, -0.5], [parts.armL, -0.22, 0.5], [parts.armR, 0.22, 0.5]]) { l.position.set(x, 0.65, z); body.add(l); M(new THREE.CylinderGeometry(0.07, 0.05, 0.65, 5), dark, 0, -0.32, 0, l); }
    const tail = new THREE.Group(); tail.position.set(0, 0.9, -0.75); body.add(tail); parts.tail = tail; const nt = T.tails || 1;
    for (let k = 0; k < nt; k++) { const tt = M(new THREE.ConeGeometry(nt > 1 ? 0.14 : 0.1, nt > 1 ? 0.95 : 0.7, 5), k % 2 && nt > 1 ? lam(0xf8e8d8) : fur, (k - (nt - 1) / 2) * 0.12, 0.05 * k, -0.3, tail); tt.rotation.set(-1.9 + k * 0.08, 0, (k - (nt - 1) / 2) * 0.35); }
  } else if (type === 'jiangshi') {
    // 殭屍：清朝官服、官帽、額頭黃符、雙臂平舉、青白臉（跳著走）
    const robe = lam(T.color), trim = lam(0x1a1a2a), skin = lam(0x9ab8a8), hatM = lam(0x1a1a1a), red = lam(0xa02020), paper = new THREE.MeshBasicMaterial({ color: 0xf0d84a }), ink = new THREE.MeshBasicMaterial({ color: 0xb01a1a });
    M(new THREE.CylinderGeometry(0.34, 0.46, 1.1, 10), robe, 0, 0.75, 0);
    M(new THREE.BoxGeometry(0.42, 0.42, 0.04), lam(0xc8a84a), 0, 0.95, 0.31); // 補子
    M(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 10), trim, 0, 0.22, 0);
    const head = new THREE.Group(); head.position.set(0, 1.55, 0); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.23, 10, 8), skin, 0, 0, 0, head);
    M(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 12), hatM, 0, 0.17, 0, head); M(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 10), hatM, 0, 0.29, 0, head); M(new THREE.SphereGeometry(0.06, 6, 5), red, 0, 0.44, 0, head);
    const tal = M(new THREE.PlaneGeometry(0.16, 0.42), paper, 0, -0.02, 0.235, head); parts.talisman = tal; M(new THREE.PlaneGeometry(0.03, 0.3), ink, 0, -0.02, 0.237, head);
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.03, 5, 4), new THREE.MeshBasicMaterial({ color: 0xff5a3a }), s * 0.08, 0.04, 0.2, head);
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group(); parts.stiff = true;
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) { a.position.set(s * 0.34, 1.22, 0); body.add(a); M(new THREE.CylinderGeometry(0.1, 0.12, 0.6, 6), robe, 0, -0.28, 0, a); M(new THREE.SphereGeometry(0.07, 6, 5), skin, 0, -0.62, 0, a); for (let k = -1; k <= 1; k++) M(new THREE.ConeGeometry(0.015, 0.12, 3), lam(0x2a2a1a), k * 0.03, -0.72, 0, a).rotation.x = Math.PI; }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.14, 0.22, 0); body.add(l); M(new THREE.BoxGeometry(0.14, 0.12, 0.26), hatM, 0, -0.16, 0.04, l); }
  } else if (type === 'skeleton') {
    // 骷髏兵：骨架、空洞眼窩鬼火、鏽劍、破盾
    const bone = lam(T.color), dark = new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), glowE = new THREE.MeshBasicMaterial({ color: T.accent || 0x7affc8 }), rust = lam(0x6a4a3a), wood = lam(0x4a3a2a);
    M(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 5), bone, 0, 0.95, -0.02);
    for (let k = 0; k < 4; k++) { const rb = M(new THREE.TorusGeometry(0.22 - k * 0.02, 0.025, 4, 10, Math.PI * 1.4), bone, 0, 1.25 - k * 0.1, 0); rb.rotation.set(Math.PI / 2, 0, -Math.PI * 0.2); }
    M(new THREE.TorusGeometry(0.2, 0.04, 4, 10), bone, 0, 0.58, 0).rotation.x = Math.PI / 2; // 骨盆
    const head = new THREE.Group(); head.position.set(0, 1.58, 0.02); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.2, 10, 8), bone, 0, 0, 0, head); M(new THREE.BoxGeometry(0.2, 0.1, 0.16), bone, 0, -0.16, 0.06, head);
    for (const s of [-1, 1]) { M(new THREE.SphereGeometry(0.055, 6, 4), dark, s * 0.075, 0.02, 0.17, head); M(new THREE.SphereGeometry(0.025, 5, 4), glowE, s * 0.075, 0.02, 0.19, head); }
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) { a.position.set(s * 0.3, 1.35, 0); body.add(a); M(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), bone, 0, -0.2, 0, a); M(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 4), bone, 0, -0.55, 0.05, a); }
    const sw = new THREE.Group(); sw.position.set(0, -0.72, 0.08); parts.armR.add(sw); M(new THREE.BoxGeometry(0.06, 0.9, 0.02), rust, 0, 0.45, 0.05, sw).rotation.x = 0.2; M(new THREE.BoxGeometry(0.22, 0.04, 0.05), wood, 0, 0, 0, sw);
    const sh = M(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 10), wood, 0.05, -0.55, 0.15, parts.armL); sh.rotation.x = Math.PI / 2; sh.scale.set(1, 1, 0.9);
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.13, 0.56, 0); body.add(l); M(new THREE.CylinderGeometry(0.035, 0.03, 0.55, 4), bone, 0, -0.28, 0, l); M(new THREE.BoxGeometry(0.1, 0.04, 0.18), bone, 0, -0.54, 0.04, l); }
  } else if (type === 'soldier' || type === 'archer') {
    // 商軍甲士（青銅甲、盔纓、圓盾、戈）／商軍弓手（皮甲、長弓、箭囊）
    const arch = type === 'archer', armor = lam(T.color), cloth = lam(arch ? 0x5a3a2a : 0x6a1a1a), skin = lam(0x6a7a5a), bronze = lam(0xa8823a), wood = lam(0x4a3420), eyeM = new THREE.MeshBasicMaterial({ color: T.accent || 0xff4a2a });
    M(new THREE.CylinderGeometry(0.3, 0.26, 0.6, 8), armor, 0, 1.12, 0); M(new THREE.CylinderGeometry(0.33, 0.36, 0.4, 8), cloth, 0, 0.66, 0);
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.15, 8, 6), armor, s * 0.32, 1.38, 0).scale.set(1, 0.6, 1); // 肩甲
    const head = new THREE.Group(); head.position.set(0, 1.6, 0); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.17, 10, 8), skin, 0, 0, 0, head);
    M(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), bronze, 0, 0.03, 0, head);
    if (!arch) { const pl = M(new THREE.ConeGeometry(0.06, 0.4, 5), lam(0xc02a1a), 0, 0.33, -0.03, head); pl.rotation.x = -0.4; }
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.025, 5, 4), eyeM, s * 0.06, 0.0, 0.16, head);
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) { a.position.set(s * 0.36, 1.36, 0); body.add(a); M(new THREE.CylinderGeometry(0.07, 0.06, 0.6, 6), armor, 0, -0.3, 0, a); M(new THREE.SphereGeometry(0.06, 6, 5), skin, 0, -0.62, 0, a); }
    if (arch) {
      const bow = new THREE.Group(); bow.position.set(0, -0.6, 0.12); parts.armL.add(bow);
      M(new THREE.TorusGeometry(0.55, 0.025, 4, 16, Math.PI * 0.9), wood, 0, 0, 0, bow).rotation.set(0, Math.PI / 2, Math.PI / 2 + Math.PI * 0.05);
      M(new THREE.CylinderGeometry(0.004, 0.004, 1.05, 3), lam(0xd8d0b0), 0, 0, -0.08, bow);
      const q = M(new THREE.CylinderGeometry(0.08, 0.07, 0.55, 8), lam(0x6a3a1a), 0.12, 1.15, -0.3); q.rotation.z = 0.4; for (let k = 0; k < 3; k++) M(new THREE.ConeGeometry(0.03, 0.12, 3), lam(0xe8e0c8), 0.2 + k * 0.03, 1.48, -0.3);
    } else {
      const sh = M(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 14), bronze, 0, -0.45, 0.18, parts.armL); sh.rotation.x = Math.PI / 2; M(new THREE.TorusGeometry(0.22, 0.03, 4, 12), lam(0x7a2a1a), 0, -0.45, 0.22, parts.armL);
      const ge = new THREE.Group(); ge.position.set(0, -0.62, 0.06); parts.armR.add(ge); M(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), wood, 0, 0.5, 0, ge);
      M(new THREE.BoxGeometry(0.06, 0.08, 0.45), bronze, 0, 1.45, 0.2, ge); M(new THREE.ConeGeometry(0.05, 0.28, 4), bronze, 0, 1.7, 0, ge); // 戈
    }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.14, 0.5, 0); body.add(l); M(new THREE.CylinderGeometry(0.08, 0.07, 0.5, 6), cloth, 0, -0.25, 0, l); M(new THREE.BoxGeometry(0.13, 0.08, 0.24), lam(0x2a1a12), 0, -0.48, 0.04, l); }
  } else if (type === 'taoist') {
    // 截教門人／術士／侍女：道袍、髮髻、拂塵或長劍（術士手持法珠）
    const robe = lam(T.color), inner = lam(0xe8e0d0), skin = lam(0xe8c8a8), hair = lam(0x1a1a1a), acc = lam(T.accent || 0xd8e0ff), steel = lam(0xd8dde8);
    M(new THREE.ConeGeometry(0.48, 1.3, 10), robe, 0, 0.65, 0); M(new THREE.CylinderGeometry(0.22, 0.3, 0.55, 8), robe, 0, 1.3, 0);
    M(new THREE.BoxGeometry(0.12, 0.7, 0.04), inner, 0, 1.1, 0.25); M(new THREE.TorusGeometry(0.27, 0.04, 4, 12), acc, 0, 1.08, 0).rotation.x = Math.PI / 2; // 衣襟、腰帶
    const head = new THREE.Group(); head.position.set(0, 1.72, 0); body.add(head); parts.head = head;
    M(new THREE.SphereGeometry(0.18, 10, 8), skin, 0, 0, 0, head); M(new THREE.SphereGeometry(0.19, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hair, 0, 0.02, -0.02, head);
    M(new THREE.SphereGeometry(0.09, 8, 6), hair, 0, 0.22, -0.04, head); M(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 4), acc, 0, 0.24, -0.04, head).rotation.z = Math.PI / 2; // 髮髻、簪
    if (!T.mage) M(new THREE.ConeGeometry(0.06, 0.22, 5), lam(0x6a6a6a), 0, -0.2, 0.1, head).rotation.x = Math.PI + 0.3; // 鬍鬚
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.025, 5, 4), new THREE.MeshBasicMaterial({ color: T.mage ? T.accent || 0xe0a0ff : 0x1a1a1a }), s * 0.065, 0.02, 0.165, head);
    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    for (const [a, s] of [[parts.armL, -1], [parts.armR, 1]]) { a.position.set(s * 0.3, 1.5, 0); body.add(a); const sl = M(new THREE.ConeGeometry(0.16, 0.65, 8, 1, true), robe, 0, -0.3, 0, a); sl.rotation.x = Math.PI; M(new THREE.SphereGeometry(0.055, 6, 5), skin, 0, -0.62, 0, a); }
    if (T.mage) { const orb = M(new THREE.SphereGeometry(0.14, 10, 8), add(T.accent || 0xe0a0ff, 0.85), 0, -0.75, 0.15, parts.armR); parts.mageOrb = orb; M(new THREE.TorusGeometry(0.24, 0.015, 4, 16), add(T.accent || 0xe0a0ff, 0.6), 0, -0.75, 0.15, parts.armR); }
    else { const sw = new THREE.Group(); sw.position.set(0, -0.66, 0.05); parts.armR.add(sw); M(new THREE.BoxGeometry(0.05, 1.0, 0.015), steel, 0, 0.55, 0.05, sw).rotation.x = 0.25; M(new THREE.BoxGeometry(0.18, 0.04, 0.05), acc, 0, 0.04, 0, sw); const ts = M(new THREE.ConeGeometry(0.04, 0.25, 4), lam(0xc02a2a), 0, -0.12, 0, sw); ts.rotation.x = Math.PI; }
    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    for (const [l, s] of [[parts.legL, -1], [parts.legR, 1]]) { l.position.set(s * 0.15, 0.12, 0.05); body.add(l); M(new THREE.BoxGeometry(0.13, 0.08, 0.26), hair, 0, -0.06, 0.06, l); }
    const rib = new THREE.Group(); rib.position.set(0, 1.1, -0.25); body.add(rib); parts.tail = rib; M(new THREE.BoxGeometry(0.08, 0.9, 0.02), acc, 0.1, -0.45, 0, rib); M(new THREE.BoxGeometry(0.08, 0.8, 0.02), acc, -0.1, -0.4, 0, rib); // 飄帶
  } else if (type === 'swordSpirit') {
    // 劍靈：飄浮的長劍＋劍穗，劍身發光（攻擊時刺向主角）
    const blade = lam(T.color, 0x202838), guard = lam(0xc8a040), glowM = add(T.color, 0.35), tas = lam(T.accent || 0xff3a3a);
    const sw = new THREE.Group(); sw.position.y = 1.0; body.add(sw); parts.head = sw;
    const bl = M(new THREE.BoxGeometry(0.12, 1.5, 0.03), blade, 0, 0, 0.5, sw); bl.rotation.x = Math.PI / 2; const tip = M(new THREE.ConeGeometry(0.085, 0.3, 4), blade, 0, 0, 1.4, sw); tip.rotation.x = Math.PI / 2; tip.scale.z = 0.3;
    M(new THREE.BoxGeometry(0.42, 0.06, 0.08), guard, 0, 0, -0.27, sw); const hilt = M(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 6), lam(0x3a2a1a), 0, 0, -0.5, sw); hilt.rotation.x = Math.PI / 2;
    M(new THREE.SphereGeometry(0.06, 6, 5), guard, 0, 0, -0.72, sw); const t = M(new THREE.ConeGeometry(0.06, 0.4, 5), tas, 0, -0.2, -0.75, sw); t.rotation.x = 0.4;
    const halo = M(new THREE.BoxGeometry(0.3, 1.9, 0.08), glowM, 0, 0, 0.45, sw); halo.rotation.x = Math.PI / 2; parts.halo = halo;
  } else if (type === 'supplyCart') {
    // 糧草車：木車＋麻袋堆，燒毀目標（不會動）
    const wood = lam(T.color), sack = lam(0xc8b080), dark = lam(0x2a1a10), flag = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide });
    M(new THREE.BoxGeometry(2.4, 0.2, 1.5), wood, 0, 0.8, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M(new THREE.TorusGeometry(0.45, 0.08, 6, 12), dark, sx * 0.8, 0.45, sz * 0.8).rotation.y = Math.PI / 2;
    for (let k = 0; k < 6; k++) M(new THREE.SphereGeometry(0.42, 8, 6), sack, -0.7 + (k % 3) * 0.7, 1.25 + Math.floor(k / 3) * 0.5, (k % 2 ? 0.25 : -0.25)).scale.set(1, 0.7, 0.8);
    M(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5), dark, 1.0, 1.9, 0); M(new THREE.PlaneGeometry(0.7, 0.45), flag, 1.35, 2.8, 0);
    parts.orbit = new THREE.Group(); body.add(parts.orbit); parts.flames = []; parts.core = new THREE.Object3D();
    const halo = M(new THREE.CylinderGeometry(1.4, 1.6, 0.1, 20), add(T.accent || 0xffb03a, 0.3), 0, 0.05, 0); parts.halo = halo;
  } else if (type === 'stele') {
    // 鎮妖封印碑：巨大石碑、發光紅色符文、環繞的封條符咒（不會動、不會攻擊）
    const stone = lam(T.color), base = lam(0x3a3632), rune = new THREE.MeshBasicMaterial({ color: T.accent || 0xff3a5a }), paper = new THREE.MeshBasicMaterial({ color: 0xf0d84a, side: THREE.DoubleSide });
    M(new THREE.BoxGeometry(2.4, 0.6, 1.6), base, 0, 0.3, 0); M(new THREE.BoxGeometry(1.7, 3.6, 0.6), stone, 0, 2.4, 0); M(new THREE.BoxGeometry(2.0, 0.5, 0.75), base, 0, 4.4, 0);
    M(new THREE.SphereGeometry(0.5, 8, 6), stone, 0, 4.9, 0).scale.set(1.6, 0.6, 0.8); // 碑首（贔屭頭）
    for (let k = 0; k < 4; k++) for (const zz of [0.31, -0.31]) M(new THREE.PlaneGeometry(0.3, 0.3), rune, (k % 2 ? 0.3 : -0.3), 1.4 + k * 0.7, zz).rotation.y = zz < 0 ? Math.PI : 0;
    const orbit = new THREE.Group(); orbit.position.y = 2.4; body.add(orbit); parts.orbit = orbit; parts.flames = []; parts.core = new THREE.Object3D();
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, t = M(new THREE.PlaneGeometry(0.22, 0.6), paper, Math.cos(a) * 1.5, Math.sin(k * 1.3) * 0.6, Math.sin(a) * 1.5, orbit); t.rotation.y = -a; }
    const pillar = M(new THREE.CylinderGeometry(0.6, 0.9, 8, 12, 1, true), add(T.accent || 0xff3a5a, 0.22), 0, 4, 0); parts.halo = pillar;
  } else { // wisp
    // 幽冥鬼火：多層火焰（白芯、藍焰、外焰閃爍）、骷髏臉、環繞小火
    const core = M(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xe8f8ff }), 0, 1.4, 0);
    const flames = [];
    for (const [r, h, c, o, y] of [[0.42, 1.2, T.color, 0.55, 1.55], [0.55, 1.6, T.accent ? T.color : 0x3a6aff, 0.35, 1.65], [0.32, 0.9, T.accent || 0xbfe8ff, 0.5, 1.6]]) { const f = M(new THREE.ConeGeometry(r, h, 10, 1, true), add(c, o), 0, y, 0); flames.push(f); }
    const halo = M(new THREE.SphereGeometry(0.62, 12, 10), add(T.color, 0.3), 0, 1.4, 0); parts.halo = halo;
    const tail = M(new THREE.ConeGeometry(0.4, 1.1, 10, 1, true), add(T.color, 0.3), 0, 0.75, 0); tail.rotation.x = Math.PI;
    const darkM = new THREE.MeshBasicMaterial({ color: 0x0a1a3a });
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.075, 6, 4), darkM, s * 0.11, 1.46, 0.27).scale.set(1, 1.3, 0.5);
    M(new THREE.BoxGeometry(0.14, 0.03, 0.02), darkM, 0, 1.3, 0.29);
    const orbit = new THREE.Group(); orbit.position.y = 1.4; body.add(orbit); parts.orbit = orbit;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; M(new THREE.SphereGeometry(0.09, 6, 5), add(0x9fe0ff, 0.8), Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75, orbit); }
    parts.flames = flames; parts.core = core;
  }
  if (T.scale) body.scale.setScalar(T.scale);
  // 地面預警圈（前搖時顯示）
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  // 頭上血條
  const hpBg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({ color: 0x220000, depthTest: false, transparent: true, opacity: 0.7 }));
  const hpFg = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), new THREE.MeshBasicMaterial({ color: 0xff5a4a, depthTest: false }));
  const hpBar = new THREE.Group(); hpBar.add(hpBg, hpFg); hpFg.position.z = 0.001; hpBar.position.y = T.height + 0.5 + (T.fly || 0); hpBar.visible = false; hpBg.renderOrder = hpFg.renderOrder = 10;
  g.add(hpBar);
  return { g, body, parts, ring, hpBar, hpFg };
}

export class Demon {
  constructor(scene, type, x, z) {
    this.type = type; this.T = FS_ENEMIES[type]; this.id = NID++; this.scene = scene;
    this.v = buildModel(type, this.T); scene.add(this.v.g); scene.add(this.v.ring);
    this.home = new THREE.Vector3(x, 0, z); this.pos = this.home.clone(); this.radius = this.T.radius;
    this.hp = this.T.hp; this.hpMax = this.T.hp; this.alive = true; this.yaw = Math.random() * Math.PI * 2;
    this.state = 'patrol'; this.t = 0; this.cd = 1 + Math.random(); this.wander = this.home.clone(); this.knock = new THREE.Vector3(); this.flash = 0; this.deadT = 0; this.bob = Math.random() * 6;
  }
  get name() { return this.T.name; }
  setState(s) { this.state = s; this.t = 0; }
  takeHit(dmg, crit, dir, knock, stun, heavy, g) {
    if (!this.alive) return;
    if (this.netPuppet) { g.onEnemyDamaged && g.onEnemyDamaged(this, Math.min(dmg, this.hp)); this.flash = 0.1; this.v.hpBar.visible = true; g.fx.number(this.pos, (crit ? '暴擊 ' : '') + dmg, crit ? 'crit' : ''); g.fx.spark(this.pos, hex(crit ? FS_FX.common.sparkCrit : FS_FX.common.sparkNormal), 8); g.fx.sound(crit ? 'crit' : 'hit'); g.coop.sendHit(this, dmg, crit, dir, knock, stun, heavy); return; } // 連線：打到房主的妖怪 → 通知房主扣血
    g.onEnemyDamaged && g.onEnemyDamaged(this, Math.min(dmg, this.hp)); // 神魂累積
    this.hp -= dmg; this.flash = 0.1; this.v.hpBar.visible = true; this.lastHitT = 0;
    g.fx.number(this.pos, (crit ? '暴擊 ' : '') + dmg, crit ? 'crit' : ''); const C = FS_FX.common; g.fx.spark(this.pos, hex(crit ? C.sparkCrit : C.sparkNormal), Math.round(C.sparkCount * (crit ? 1.7 : 1))); g.fx.sound(crit ? 'crit' : 'hit');
    if (this.hp <= 0) { this.hp = 0; this.alive = false; this.setState('dead'); this.v.ring.material.opacity = 0; g.onEnemyKilled(this); g.fx.sound('die'); return; }
    if (this.T.poise === 0 || heavy) { this.setState('hurt'); this.stun = stun * (this.T.poise ? 0.6 : 1); this.knock.copy(dir).multiplyScalar(knock * (this.T.poise ? 0.4 : 1)); this.v.ring.material.opacity = 0; }
    if (this.state === 'patrol' || this.state === 'return') this.setState('chase');
  }
  update(dt, g) {
    const T = this.T, h = g.targetOf ? g.targetOf(this) : g.hero, v = this.v; this.t += dt; this.cd -= dt; this.flash = Math.max(0, this.flash - dt); this.bob += dt;
    this.markT = Math.max(0, (this.markT || 0) - dt); this.updateMark();
    if (this.state === 'dead') {
      this.deadT += dt; v.g.position.y = -Math.max(0, this.deadT - 0.6) * 1.2; v.body.rotation.x = Math.min(1.4, this.deadT * 3) * (T.fly ? 0 : 1);
      if (T.fly) v.body.scale.setScalar(Math.max(0.01, 1 - this.deadT * 1.5) * (T.scale || 1));
      v.hpBar.visible = false; if (this.deadT > 2.5) v.g.visible = false; this.sync(dt); return;
    }
    if (this.netPuppet) { // 連線一般玩家：依房主傳來的位置內插移動
      const n = this.net; if (n) { const k = Math.min(1, dt * 10); this.pos.x += (n.x - this.pos.x) * k; this.pos.z += (n.z - this.pos.z) * k; this.yaw += angDiff(n.yaw, this.yaw) * k; if (n.st && n.st !== this.state && n.st !== 'dead') this.setState(n.st); }
      v.g.visible = true; if (this.state !== 'windup') v.ring.material.opacity = 0; this.sync(dt); return;
    }
    if (T.static) { v.g.visible = true; this.sync(dt); return; } // 封印碑：不動、不攻擊
    if (updateFrozen(this, dt, v.g)) { v.g.visible = true; v.ring.material.opacity = 0; v.g.position.x = this.pos.x; v.g.position.z = this.pos.z; v.g.rotation.y = this.yaw; return; } // 結凍：完全不動（不更新動作＝姿勢定格）
    const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z, d = Math.hypot(dx, dz), toHero = Math.atan2(dx, dz);
    const active = d < FS_ACTIVE_RANGE || this.state === 'chase' || this.state === 'return'; v.g.visible = active; if (!active) { v.ring.material.opacity = 0; return; }
    const dh = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    const face = (a, k = 8) => { this.yaw += angDiff(a, this.yaw) * Math.min(1, dt * k); };
    if (this.slowT > 0) this.slowT -= dt; // 獸神化：緩速
    const move = (ax, az, sp) => { if (this.slowT > 0) sp *= this.slowMul || 0.5; const l = Math.hypot(ax, az) || 1; this.pos.x += ax / l * sp * dt; this.pos.z += az / l * sp * dt; face(Math.atan2(ax, az)); };
    switch (this.state) {
      case 'patrol':
        if (h.alive && d < T.aggro) { this.setState('chase'); break; }
        if (this.t > 2.5 || Math.hypot(this.wander.x - this.pos.x, this.wander.z - this.pos.z) < 0.5) { if (this.t > 2.5) { this.t = 0; this.wander.set(this.home.x + (Math.random() - 0.5) * 8, 0, this.home.z + (Math.random() - 0.5) * 8); } }
        else move(this.wander.x - this.pos.x, this.wander.z - this.pos.z, T.speed * 0.35);
        break;
      case 'chase':
        if (!h.alive || dh > T.leash || d > T.aggro * 1.8) { this.setState('return'); break; }
        if (T.orb) { // 遠程：保持距離、冷卻好就施法
          if (d < T.keep - 1) move(-dx, -dz, T.speed * 0.8); else if (d > T.range * 0.85) move(dx, dz, T.speed); else face(toHero);
          if (d <= T.range && this.cd <= 0) this.setState('windup');
        } else if (d <= T.range + h.radius && this.cd <= 0) this.setState('windup');
        else if (d > T.range * 0.7) move(dx, dz, T.speed); else face(toHero);
        break;
      case 'windup': {
        if (this.t < T.windup * 0.65) face(toHero, 10);
        const k = this.t / T.windup; const r = T.aoe || T.range;
        if (!T.orb) { v.ring.material.opacity = 0.25 + k * 0.5; v.ring.scale.setScalar(r * (0.4 + k * 0.6)); const f = T.aoe ? T.range * 0.6 : T.range * 0.5; v.ring.position.set(this.pos.x + Math.sin(this.yaw) * f, 0.06, this.pos.z + Math.cos(this.yaw) * f); }
        if (this.t >= T.windup) this.attack(g);
        break; }
      case 'recover': if (this.t >= T.recover) this.setState('chase'); break;
      case 'hurt':
        this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.max(0, 1 - dt * 7));
        if (this.t >= this.stun) this.setState('chase');
        break;
      case 'return':
        move(this.home.x - this.pos.x, this.home.z - this.pos.z, T.speed * 1.2); this.hp = Math.min(this.hpMax, this.hp + this.hpMax * 0.25 * dt);
        if (dh < 1) { this.setState('patrol'); this.hp = this.hpMax; v.hpBar.visible = false; }
        if (h.alive && d < T.aggro * 0.6 && dh < T.leash * 0.7) this.setState('chase');
        break;
    }
    // 互相推開
    for (const o of g.enemies) { if (o === this || !o.alive) continue; const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz), r = this.radius + o.radius; if (od < r && od > 1e-4) { this.pos.x += ox / od * (r - od) * 0.5; this.pos.z += oz / od * (r - od) * 0.5; } }
    if (h.alive) { const r = this.radius + h.radius; if (d < r && d > 1e-4) { this.pos.x -= dx / d * (r - d); this.pos.z -= dz / d * (r - d); } }
    g.world.resolve(this.pos, this.radius);
    this.sync(dt);
  }
  attack(g) {
    const T = this.T, h = g.targetOf ? g.targetOf(this) : g.hero, v = this.v; v.ring.material.opacity = 0; this.cd = T.cd; this.setState('recover');
    if (T.orb) { g.combat.enemyOrb(this, h, T.orb); g.fx.sound('orb'); return; }
    const P = g.players ? g.players() : [g.hero]; // 連線：範圍內所有玩家都會被打到
    if (T.aoe) { // 石甲妖：前方地面範圍重擊
      const f = T.range * 0.6, cx = this.pos.x + Math.sin(this.yaw) * f, cz = this.pos.z + Math.cos(this.yaw) * f;
      g.fx.spark({ x: cx, y: -0.8, z: cz }, 0xc8b8a0, 14); g.shake(0.35);
      for (const q of P) if (q.alive && Math.hypot(q.pos.x - cx, q.pos.z - cz) < T.aoe + q.radius && q.pos.y < 1.2) q.receiveHit(T.atk, this.pos, g);
    } else {
      for (const q of P) { if (!q.alive) continue; const dx = q.pos.x - this.pos.x, dz = q.pos.z - this.pos.z;
        if (Math.hypot(dx, dz) <= T.range + q.radius + 0.3 && Math.abs(angDiff(Math.atan2(dx, dz), this.yaw)) < 1.1 && q.pos.y < 1.2) q.receiveHit(T.atk, this.pos, g); }
    }
  }
  sync(dt) {
    const v = this.v, T = this.T; v.g.position.x = this.pos.x; v.g.position.z = this.pos.z; if (this.state !== 'dead') v.g.position.y = T.fly ? Math.sin(this.bob * 2) * 0.15 : 0;
    v.g.rotation.y = this.yaw;
    const s = this.state, k = Math.min(1, dt * 14);
    if (v.parts.armR) {
      let ar = 0, al = 0;
      if (s === 'windup') { ar = -2.4 * Math.min(1, this.t / T.windup); al = T.aoe ? ar : 0; } else if (s === 'recover' && this.t < 0.15) { ar = 0.6; al = T.aoe ? 0.6 : 0; } else if (s === 'chase' || s === 'patrol' || s === 'return') { ar = Math.sin(this.bob * 8) * 0.5; al = -ar; }
      if (v.parts.stiff) { ar = -1.5 + (s === 'windup' ? -0.4 * Math.min(1, this.t / T.windup) : 0); al = ar; }
      v.parts.armR.rotation.x += (ar - v.parts.armR.rotation.x) * k; v.parts.armL.rotation.x += (al - v.parts.armL.rotation.x) * k;
    }
    if (v.parts.halo) v.parts.halo.scale.setScalar(1 + Math.sin(this.bob * 6) * 0.08 + (s === 'windup' ? this.t * 0.6 : 0));
    const moving = s === 'chase' || s === 'patrol' || s === 'return';
    if (v.parts.stiff) { v.body.position.y = moving ? Math.abs(Math.sin(this.bob * 6)) * 0.38 : s === 'windup' ? Math.min(1, this.t / T.windup) * 0.5 : 0; if (v.parts.talisman) v.parts.talisman.rotation.x = -0.3 - Math.abs(Math.sin(this.bob * 6)) * 0.6; }
    else if (v.parts.legL) { const sw = moving ? Math.sin(this.bob * (T.poise ? 5 : 10)) * (T.poise ? 0.35 : 0.6) : 0; v.parts.legL.rotation.x += (sw - v.parts.legL.rotation.x) * k; v.parts.legR.rotation.x += (-sw - v.parts.legR.rotation.x) * k; }
    if (v.parts.tail) v.parts.tail.rotation.y = Math.sin(this.bob * 4) * 0.5;
    if (v.parts.tentacles) v.parts.tentacles.children.forEach((t, i) => { t.rotation.x = Math.sin(this.bob * 3 + i) * 0.35; t.rotation.z = Math.cos(this.bob * 2.5 + i) * 0.3; });
    if (v.parts.mageOrb) v.parts.mageOrb.scale.setScalar(1 + Math.sin(this.bob * 8) * 0.15 + (s === 'windup' ? this.t * 1.5 : 0));
    if ((T.base || this.type) === 'swordSpirit') { v.parts.head.rotation.z += dt * (s === 'windup' ? 14 : 3); v.parts.head.position.z = s === 'recover' && this.t < 0.2 ? 0.8 : 0; }
    else if (v.parts.head && T.poise === 0 && s === 'windup') v.parts.head.rotation.x = -0.3; else if (v.parts.head) v.parts.head.rotation.x *= 0.9;
    if (v.parts.flames) { v.parts.flames.forEach((f, i) => { f.scale.set(1 + Math.sin(this.bob * (9 + i * 3)) * 0.12, 1 + Math.sin(this.bob * (7 + i * 2) + i) * 0.18, 1 + Math.cos(this.bob * (8 + i)) * 0.12); f.rotation.y += dt * (2 + i); }); v.parts.orbit.rotation.y += dt * 3; v.parts.core.scale.setScalar(1 + (s === 'windup' ? this.t * 0.8 : Math.sin(this.bob * 12) * 0.06)); }
    v.body.position.x = this.flash > 0 ? (Math.random() - 0.5) * 0.08 : 0;
    if (s === 'hurt') v.body.rotation.x = -0.3; else if (s !== 'dead') v.body.rotation.x *= 0.8;
    v.hpFg.scale.x = Math.max(0.001, this.hp / this.hpMax); v.hpFg.position.x = -(1 - v.hpFg.scale.x) / 2;
    if (v.hpBar.visible) v.hpBar.quaternion.copy(this.scene.userData.camQuat || v.hpBar.quaternion).premultiply(v.g.quaternion.clone().invert());
  }
  // 天眼標記：頭上金色印記
  updateMark() {
    if (this.markT > 0 && this.alive) {
      if (!this.markMesh) { this.markMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xffd36a })); this.markMesh.position.y = this.T.height + 0.95 + (this.T.fly || 0); this.v.g.add(this.markMesh); }
      this.markMesh.visible = true; this.markMesh.rotation.y += 0.08;
    } else if (this.markMesh) this.markMesh.visible = false;
  }
  dispose() { this.scene.remove(this.v.g); this.scene.remove(this.v.ring); }
}
