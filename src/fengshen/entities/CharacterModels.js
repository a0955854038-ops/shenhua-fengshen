// 角色 GLB 模型（使用者提供，見 ASSET_INDEX.md）：載入快取、骨架複製、動畫混合器、去除根位移
// GlbView 與 Hero.js 的 ProcView 介面相同（root、animate(h, dt)），可直接替換成主角外觀。
// 沒有動畫的模型（凡身妲己）用「程序化骨骼動畫」：以模型空間軸旋轉指定骨頭（rig 對照表）。
import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loadGLB } from '../../shared/assets/gltf.js';
import { fitObjectTextures } from '../../shared/render/texBudget.js';
import { FS_COMBO, FS_ANIM } from '../config.js';

// 模型資料：id → 檔案、原始身高（公尺）、程序化骨架對照、武器骨頭
export const MODELS = {
  yangjian_h: { name: '凡身楊戩', weapon: 'Bone_056', gripOffset: [0.0068, 0.0043, -0.0257] }, // 手指已彎成握拳（tools/curl-fingers.mjs）；gripOffset＝拳頭中心在掌心骨頭座標的位置，武器握把對齊這裡
  yangjian_d: { name: '神化楊戩', weapon: 'Bone_049' }, // 原本自帶的長槍已移除，改拿三尖兩刃刀（左手的劍保留）
  daji_h: { name: '凡身妲己', weapon: 'Bone_035', rig: { hips: 'Bone_000', spine: 'Bone_004', head: 'Bone_031', legL: 'Bone_024', legR: 'Bone_029', shinL: 'Bone_023', shinR: 'Bone_028', armL: 'Bone_043', armR: 'Bone_037', foreL: 'Bone_042', foreR: 'Bone_036' } },
  daji_d: { name: '神化妲己', weapon: 'Bone_044' },
  aobing_h: { name: '凡身敖丙', weapon: 'Bone_052' }, aobing_d: { name: '神化敖丙' },
  // 獸神化（第三型態，使用者提供 G:\獸神化）：四足獸形，動作含 TailWhip／Cast／Howl
  yangjian_s: { name: '獸神化楊戩' }, nezha_s: { name: '獸神化哪吒' }, aobing_s: { name: '獸神化敖丙' }, huangtianhua_s: { name: '獸神化黃天化' }, leizhenzi_s: { name: '獸神化雷震子' }, daji_s: { name: '獸神化妲己' },
  nezha_h: { name: '凡身哪吒', weapon: 'Bone_024', trail: { bone: 'Bone_025', from: [0.2001, 0.8688, -0.0635], to: [-0.3096, -0.7413, 0.107] } }, /* trail：模型自帶的小槍在 Bone_025 座標中的槍尾→槍頭（tools/_spearaxis.mjs 算的），攻擊殘影沿著槍身 */ nezha_d: { name: '神化哪吒', weapon: 'Bone_024' }, /* 人形保留自帶的小槍；神化的槍已移除，改拿火尖槍 */ xiaotian: { name: '嘯天犬' }, huangtianhua_h: { name: '凡身黃天化', weapon: 'Bone_035' }, huangtianhua_d: { name: '神化黃天化', weapon: 'Bone_027' }, kui_boss: { name: '雷獸夔' }, leizhenzi_h: { name: '凡身雷震子', weapon: 'Bone_019' }, leizhenzi_d: { name: '神化雷震子', weapon: 'Bone_017' }, pheasant_boss: { name: '九頭雉雞精' },
  // 第 6～10 關 Boss（使用者提供 G:\神話封神Boss，Meshy 綁骨；動作由 tools/boss-anim.mjs 產生）
  kongxuan_boss: { name: '孔宣' }, kongxuan_s2: { name: '孔宣・五色神雀' }, wenzhong_boss: { name: '聞太師・聞仲' }, wenzhong_s2: { name: '聞太師・騎墨麒麟' },
  pipa_boss: { name: '玉石琵琶精' }, // 第五關中頭目（使用者上傳 琵琶精.glb，tools/boss-anim.mjs 撥弦／舉琴動作）
  yunxiao_boss: { name: '雲霄娘娘' }, qiongxiao_boss: { name: '瓊霄娘娘' }, bixiao_boss: { name: '碧霄娘娘' }, jinling_boss: { name: '金靈聖母' }, duobao_boss: { name: '多寶道人' }, tongtian_boss: { name: '通天教主' }, tongtian_s2: { name: '通天教主・紫黑劍龍' },
  // 角色武器（使用者提供 武器.glb，tools/split-weapons.mjs 拆成六把；握把在原點、尖端朝 +Y，長度＝公尺）
  wpn_yangjian: { name: '三尖兩刃刀', kind: 'spear' }, wpn_nezha: { name: '火尖槍', kind: 'spear' }, wpn_daji: { name: '九尾狐靈扇', kind: 'fan' },
  wpn_aobing: { name: '冰龍戟', kind: 'spear' }, wpn_leizhenzi: { name: '雷神棍', kind: 'staff' }, wpn_huangtianhua: { name: '玉金錘', kind: 'hammer', roll: Math.PI / 2 }, // roll：沿柄轉 90°，錘頭敲擊端朝正前方
  villager_m: { name: '村男' },
  villager_f: { name: '村女' },
};
const cache = new Map();
// 線上試玩（claude.ai artifact）不能放 .glb，建置時用 VITE_MODEL_EXT=.glb.json（base64 包裝，見 shared/assets/binary.js）
export const modelUrl = (id) => `./models/${id}${import.meta.env.VITE_MODEL_EXT || '.glb'}`;

// 模型處理：材質不要全金屬（場景沒有環境貼圖會變黑）、蒙皮網格不做視錐剔除、動畫去掉水平根位移
function prep(gltf, id) {
  const scene = gltf.scene; let rootBone = null;
  // 手機：角色顏色貼圖保留 1024、法線／粗糙度縮到 512；武器（畫面上很小）顏色 512、其他 256
  if (String(id).startsWith('wpn_')) fitObjectTextures(scene, 512, 256); else fitObjectTextures(scene, 1024, 512);
  scene.traverse((o) => {
    if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; const m = o.material; if (m && m.isMeshStandardMaterial) { m.metalness = Math.min(m.metalness, 0.25); m.roughness = Math.max(m.roughness, 0.55); m.envMapIntensity = 0; } }
    if (o.isBone && !rootBone && !(o.parent && o.parent.isBone)) rootBone = o;
  });
  const box = new THREE.Box3().setFromObject(scene); const height = Math.max(0.1, box.max.y - box.min.y);
  const center = box.getCenter(new THREE.Vector3());
  const clips = {}, attach = [];
  for (const c of gltf.animations) {
    // 武器綁定片段（只有少數軌道、目標不是骨頭，例如神化哪吒的「劍_左手」「長槍_右手」）：一直播放，讓武器留在手上
    if (c.tracks.length <= 6 && c.tracks.every((t) => !/^Bone_|^mixamorig|Hips|Spine/.test(t.name))) { attach.push(c); continue; }
    for (const t of c.tracks) {
      if (!rootBone || !t.name.startsWith(rootBone.name + '.position')) continue;
      const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
    }
    clips[c.name] = c;
  }
  return { scene, clips, attach, height, center, rootName: rootBone && rootBone.name };
}
export function loadModel(id) {
  if (!cache.has(id)) cache.set(id, loadGLB(modelUrl(id)).then((g) => prep(g, id)));
  return cache.get(id);
}
// 預先載入一批模型；回傳每個 id 的成功與否（失敗的會用程序化模型代替）
export async function preloadModels(ids, onProgress) {
  let done = 0; const ok = {};
  await Promise.all(ids.map((id) => loadModel(id).then(() => { ok[id] = true; }, (e) => { ok[id] = false; console.warn('模型載入失敗', id, e && e.message); }).finally(() => { done++; onProgress && onProgress(done, ids.length); })));
  return ok;
}

// 三尖兩刃刀（自製程序化武器）掛在手骨：靜止姿勢時刀身垂直、刀刃朝上
function buildSpear(glowy) {
  const g = new THREE.Group();
  const shaft = new THREE.MeshLambertMaterial({ color: 0x5a2a20 }), steel = new THREE.MeshLambertMaterial({ color: 0xe6eef6, emissive: glowy ? 0x2a6aff : 0x101418, emissiveIntensity: glowy ? 0.8 : 1 }), gold = new THREE.MeshLambertMaterial({ color: 0xd9a441, emissive: 0x3a2400 });
  const M = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  M(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 6), shaft, 0, 0.55, 0);
  M(new THREE.ConeGeometry(0.06, 0.5, 4), steel, 0, 1.95, 0);
  for (const s of [-1, 1]) M(new THREE.ConeGeometry(0.04, 0.3, 4), steel, s * 0.1, 1.78, 0).rotation.z = -s * 0.35;
  M(new THREE.BoxGeometry(0.28, 0.05, 0.07), gold, 0, 1.68, 0);
  return g;
}

// 黃金棍（雷震子，自製程序化武器）：金色棍身、兩端深金箍環；握在中段
function buildStaff() {
  const g = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: 0xe8b43a, emissive: 0x3a2400 }), band = new THREE.MeshLambertMaterial({ color: 0x9a5a1a, emissive: 0x200c00 }), cap = new THREE.MeshLambertMaterial({ color: 0xffd86a, emissive: 0x4a3000 });
  const M = (geo, m, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; g.add(o); return o; };
  M(new THREE.CylinderGeometry(0.03, 0.03, 2.0, 10), gold, 0);
  for (const s of [-1, 1]) { M(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 10), band, s * 0.86); M(new THREE.CylinderGeometry(0.038, 0.034, 0.08, 10), cap, s * 1.0); for (const k of [0.7, 0.62]) M(new THREE.TorusGeometry(0.034, 0.008, 6, 12).rotateX(Math.PI / 2), band, s * k); }
  return g;
}

// 黃天化的八角玉銅錘：青玉八角錘頭＋金邊、兩面金色龍首、紅纏柄、蓮花金箍、玉珠柄尾（依設定圖）
// 黃天化人形：八面錘（第一版外型：八角玉柱錘頭橫向、兩端金色龍首，使用者指定改回）
function buildHammer() {
  const g = new THREE.Group();
  const jade = new THREE.MeshLambertMaterial({ color: 0x5a8a6a, emissive: 0x0a1a10 }), gold = new THREE.MeshLambertMaterial({ color: 0xd8a83a, emissive: 0x3a2400 }), red = new THREE.MeshLambertMaterial({ color: 0x7a2418, emissive: 0x1a0402 }), jade2 = new THREE.MeshLambertMaterial({ color: 0x8ab89a, emissive: 0x102018 });
  const M = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  M(new THREE.CylinderGeometry(0.028, 0.03, 1.05, 10), red, 0, 0.2, 0); // 紅纏柄
  for (const y of [-0.18, 0.05, 0.3, 0.52]) M(new THREE.TorusGeometry(0.031, 0.007, 4, 12), gold, 0, y, 0).rotation.x = Math.PI / 2;
  M(new THREE.CylinderGeometry(0.045, 0.035, 0.08, 10), gold, 0, 0.66, 0); M(new THREE.CylinderGeometry(0.06, 0.04, 0.07, 8), gold, 0, 0.72, 0); // 蓮花金箍
  M(new THREE.SphereGeometry(0.05, 10, 8), jade2, 0, -0.38, 0); M(new THREE.CylinderGeometry(0.035, 0.03, 0.06, 8), gold, 0, -0.32, 0); // 柄尾玉珠
  const head = new THREE.Group(); head.position.y = 0.97; head.rotation.z = Math.PI / 2; g.add(head); // 錘頭直立：八角面朝上（使用者指定）
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.46, 8), jade); core.rotation.z = Math.PI / 2; core.rotation.x = Math.PI / 8; head.add(core);
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.04, 8), gold); rim.rotation.z = Math.PI / 2; rim.rotation.x = Math.PI / 8; rim.position.x = s * 0.21; head.add(rim);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), gold); face.position.x = s * 0.235; face.rotation.y = s * Math.PI / 2; head.add(face); // 龍首
    for (const z of [-0.06, 0.06]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 5), gold); h.position.set(s * 0.25, 0.1, z); h.rotation.z = -s * 0.6; head.add(h); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 4, 10), gold); ring.position.set(s * 0.25, -0.07, 0); ring.rotation.y = Math.PI / 2; head.add(ring);
  }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + Math.PI / 8, e = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.018), gold); e.position.set(0, Math.cos(a) * 0.235, Math.sin(a) * 0.235); head.add(e); } // 八角金邊
  return g;
}

const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

export class GlbView {
  // opts：height 目標身高（公尺）、spear 是否掛武器、tint 顏色（可選）
  // weapon：'spear' 三尖兩刃刀、'staff' 黃金棍、false 不掛（模型自帶武器的不用掛）
  constructor(id, asset, { height = 1.8, weapon = false, glowSpear = false } = {}) {
    this.trailDef = (MODELS[id] || {}).trail || null; // 模型自帶武器的殘影位置（沒有掛武器物件時用）
    this.id = id; this.isGlb = true; this.asset = asset; this.root = new THREE.Group();
    this.pivot = new THREE.Group(); this.root.add(this.pivot);
    this.model = skClone(asset.scene); this.scale = height / asset.height; this.model.scale.setScalar(this.scale);
    this.model.position.set(-asset.center.x * this.scale, 0, -asset.center.z * this.scale);
    this.pivot.add(this.model);
    this.mixer = new THREE.AnimationMixer(this.model); this.actions = {}; this.cur = null; this.curKey = null;
    for (const c of asset.attach || []) this.mixer.clipAction(c).play();
    this.bones = {}; this.model.traverse((o) => { if (o.isBone) this.bones[o.name] = o; });
    const info = MODELS[id] || {}; this.weaponBoneName = info.weapon || null; // 武器拖尾用
    if (weapon && info.weapon && this.bones[info.weapon]) this.attachSpear(this.bones[info.weapon], glowSpear, weapon);
    if (info.rig && !Object.keys(asset.clips).length) this.initRig(info.rig);
    this.walkPhase = 0; this.lastAction = -1;
  }
  has(name) { return !!this.asset.clips[name]; }
  action(name) { if (!this.actions[name]) { const c = this.asset.clips[name]; if (!c) return null; this.actions[name] = this.mixer.clipAction(c); } return this.actions[name]; }
  // 播放動畫（crossfade）；key 不同或 restart 時從頭播
  play(name, { fade = 0.15, loop = true, ts = 1, restart = false, key = name, at = 0 } = {}) {
    const a = this.action(name); if (!a) return null;
    a.timeScale = ts;
    if (this.curKey === key && !restart) return a;
    a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); a.clampWhenFinished = !loop; a.time = at * a.getClip().duration; a.enabled = true; a.setEffectiveWeight(1);
    if (this.cur && this.cur !== a) { a.crossFadeFrom(this.cur, fade, false); } a.play();
    this.cur = a; this.curKey = key; return a;
  }
  update(dt) { this.mixer.update(dt); }
  // 依「動作」播放（對照表 FS_ANIM，可在 GM 編輯器修改）：找不到片段時退回預設
  anim(act) { const m = FS_ANIM[this.id] || {}, d = FS_ANIM.default; const a = { ...(d[act] || {}), ...(m[act] || {}) }; if (!this.asset.clips[a.clip]) a.clip = (d[act] || {}).clip; return a; }
  playAct(act, o = {}) { const a = this.anim(act); return this.play(a.clip, { ...o, ts: (o.ts ?? 1) * (a.speed ?? 1), key: o.key ?? act }); }
  attachSpear(hand, glowy, kind = 'spear') {
    this.model.updateMatrixWorld(true);
    const wa = typeof kind === 'string' && kind.startsWith('wpn_') && weaponAssets.get(kind); // 武器模型（已在 makeView 載好）
    const s = wa ? (() => { const g = new THREE.Group(), m = wa.scene.clone(); m.rotation.y = MODELS[kind].roll || 0; g.add(m); return g; })() : kind === 'staff' ? buildStaff() : kind === 'hammer' ? buildHammer() : buildSpear(glowy); const hw = new THREE.Vector3(), hq = new THREE.Quaternion(), hs = new THREE.Vector3();
    hand.matrixWorld.decompose(hw, hq, hs);
    // 刀在世界中垂直：local = 手骨世界旋轉的反向；縮放抵銷模型縮放
    s.quaternion.copy(hq).invert(); s.scale.setScalar(this.scale * this.asset.height / 1.8 / hs.x);
    const go = (MODELS[this.id] || {}).gripOffset; if (go) s.position.fromArray(go); else s.position.set(0, 0, 0); if (!wa && kind !== 'staff') s.children.forEach((c) => { c.position.y -= 0.2; }); // 刀：握在刀桿下三分之一處；棍：握中段（武器模型本身握把就在原點）
    hand.add(s); this.spear = s; this.weaponKind = wa ? (MODELS[kind].kind || 'spear') : kind;
    if (wa) { const bb = new THREE.Box3().setFromObject(wa.scene); s.userData.axis = 'y'; s.userData.lo = bb.min.y; s.userData.hi = bb.max.y; } // 武器模型都是沿 +Y：殘影固定沿長邊（扇子不會被當成橫的）
  }
  // ---- 三尖兩刃刀方向：不跟手骨轉，依動作決定刀尖方向（攻擊時朝前方＝敵人方向）----
  aimSpear(h, dt) {
    const s = this.spear; if (!s) return;
    const st = h.state, cl = (x) => Math.max(0, Math.min(1, x)); let yaw = 0, pitch = 1.35, k = 10; // yaw：左右（+＝角色左邊）、pitch：仰角
    if (st === 'attack') {
      const A = h.combo[h.comboIdx], p = cl((h.t - A.hitStart * 0.4) / Math.max(0.05, A.hitEnd - A.hitStart * 0.4)); k = 30;
      if (h.comboIdx === 0) { yaw = -1.0 + 2.0 * p; pitch = -0.05; } else if (h.comboIdx === 1) { yaw = 1.0 - 2.0 * p; pitch = 0; } else { yaw = 0; pitch = -0.08; }
    } else if (st === 'skill') {
      const S = h.skill || {}; k = 26;
      if (S.dash || S.multiHit || S.range) { yaw = 0; pitch = -0.05; }
      else { const c = S.castAt || 0.3; pitch = h.t < c ? 1.3 : Math.max(-0.05, 1.3 - (h.t - c) * 12); }
    } else if (st === 'transform') { pitch = 1.5; k = 8; }
    else if (h.blocking) { yaw = 1.45; pitch = 0.35; k = 20; }
    else if (st === 'dodge') { yaw = 0.15; pitch = 0.25; k = 16; }
    else if (st === 'move') { yaw = 0.1; pitch = (h.speedNow || 0) > 6 ? 0.3 : 0.75; } // 奔跑：刀尖朝前斜下持刀
    else if (st === 'dead') return;
    if (this.weaponKind === 'hammer' && (st === 'idle' || st === 'move' || st === 'hurt')) { yaw = 0; pitch = st === 'move' && (h.speedNow || 0) > 6 ? 1.1 : 1.52; } // 錘：平時直立握著（不往前斜）
    const cp = Math.cos(pitch), dir = new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp).normalize();
    const want = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this._spq = this._spq ? this._spq.slerp(want, Math.min(1, dt * k)) : want.clone();
    const hand = s.parent; hand.updateWorldMatrix(true, false);
    const hq = new THREE.Quaternion(), pq = new THREE.Quaternion(); hand.matrixWorld.decompose(new THREE.Vector3(), hq, new THREE.Vector3()); this.root.getWorldQuaternion(pq); pq.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.pivot.rotation.y)); // 不含前傾，含迴旋
    s.quaternion.copy(hq.invert()).multiply(pq).multiply(this._spq);
  }
  // ---- 程序化骨骼動畫（沒有動畫的模型）----
  initRig(map) {
    this.model.updateMatrixWorld(true); this.rig = {};
    const inv = new THREE.Quaternion(); this.model.getWorldQuaternion(inv); inv.invert();
    for (const [k, n] of Object.entries(map)) {
      const b = this.bones[n]; if (!b) continue;
      const pq = new THREE.Quaternion(); b.parent.getWorldQuaternion(pq); pq.premultiply(inv); // 父骨在模型空間的旋轉
      this.rig[k] = { b, rest: b.quaternion.clone(), pq, pqi: pq.clone().invert(), cur: new THREE.Vector3(), restPos: b.position.clone() };
    }
  }
  rigSet(k, x, y, z, dt, speed = 16) {
    const r = this.rig[k]; if (!r) return; const f = Math.min(1, dt * speed);
    r.cur.x += (x - r.cur.x) * f; r.cur.y += (y - r.cur.y) * f; r.cur.z += (z - r.cur.z) * f;
    _q.setFromEuler(_e.set(r.cur.x, r.cur.y, r.cur.z)); // 模型空間旋轉 R
    r.b.quaternion.copy(r.pqi).multiply(_q).multiply(r.pq).multiply(r.rest); // L' = P⁻¹·R·P·L
  }
  rigPose(h, dt) {
    const s = h.state, sp = h.speedNow || 0; let lL = 0, lR = 0, aL = 0, aR = 0, aLz = 0, aRz = 0, tX = 0, tY = 0, sL = 0, sR = 0, fR = 0, bob = 0, spin = 0;
    if (s === 'move' || s === 'walk') { this.walkPhase += dt * (sp > 6 ? 11 : 8); const a = Math.min(1, sp / 5) * 0.55; lL = Math.sin(this.walkPhase) * a; lR = -lL; sL = Math.max(0, -Math.sin(this.walkPhase)) * 0.5; sR = Math.max(0, Math.sin(this.walkPhase)) * 0.5; aL = -lL * 0.7; aR = lL * 0.7; tX = sp > 6 ? 0.15 : 0.04; bob = Math.abs(Math.cos(this.walkPhase)) * 0.04; }
    else if (s === 'idle' || s === 'talk') { const t = performance.now() / 1000; tX = Math.sin(t * 1.6) * 0.02; aL = Math.sin(t * 1.6) * 0.04; aR = -aL; if (s === 'talk') aR = -0.6 + Math.sin(t * 3) * 0.15; }
    if (h.blocking) { aR = -1.2; aRz = 0.6; aL = -1.0; aLz = -0.5; }
    if (s === 'attack') { const A = (h.combo && h.combo[h.comboIdx]) || FS_COMBO[Math.max(0, h.comboIdx)], k = Math.min(1, h.t / A.hitEnd); tY = (h.comboIdx === 1 ? -1 : 1) * (0.9 - k * 1.8); aR = -1.5; aRz = 0.3; fR = -0.3; if (h.comboIdx === 2) { tX = 0.3; aR = -1.6; aL = -1.1; lL = 0.5; lR = -0.4; } }
    else if (s === 'skill' || s === 'transform') { const S = h.skill || {}; if (S.multiHit) { spin = Math.min(1, Math.max(0, (h.t - S.hitStart) / (S.hitEnd - S.hitStart))) * Math.PI * 4; aR = -1.4; aRz = 0.9; aL = -1.4; aLz = -0.9; } else if (S.dash) { tX = 0.4; aR = -1.6; aL = -1.2; lL = 0.7; lR = -0.5; } else { aR = -2.5 + Math.min(1, h.t / (S.castAt || 0.3)) * 1.2; aL = -1.6; } }
    else if (s === 'dodge') { tX = 0.7; lL = -1.0; lR = -0.7; sL = sR = 1.0; bob = -0.2; }
    else if (s === 'hurt') { tX = -0.3; aL = -0.5; aR = -0.4; }
    if (h.grounded === false) { lL = -0.6; lR = 0.3; sL = 0.9; sR = 0.4; }
    this.rigSet('legL', lL, 0, 0, dt); this.rigSet('legR', lR, 0, 0, dt); this.rigSet('shinL', sL, 0, 0, dt); this.rigSet('shinR', sR, 0, 0, dt);
    this.rigSet('armL', aL, 0, aLz, dt); this.rigSet('armR', aR, 0, aRz, dt); this.rigSet('foreR', fR, 0, 0, dt);
    this.rigSet('spine', tX, tY, 0, dt, s === 'attack' ? 26 : 14);
    this.pivot.position.y += (bob - this.pivot.position.y) * Math.min(1, dt * 12); this.pivot.rotation.y = spin;
    if (s === 'dead') { this.pivot.rotation.x = -Math.min(Math.PI / 2, (h.deadT || 0) * 4); this.pivot.position.y = 0.1; } else this.pivot.rotation.x *= 0.8;
  }

  // ---- 主角驅動（狀態 → 動畫片段）----
  animate(h, dt) {
    if (this.rig) { this.rigPose(h, dt); this.aimSpear(h, dt); return; }
    const s = h.state; let lean = 0, spin = 0;
    if (s === 'dead') this.playAct('death', { loop: false, fade: 0.2 });
    else if (FS_ANIM[this.id] && FS_ANIM[this.id].hover && (s === 'move' || s === 'idle' || s === 'dodge' || h.grounded === false) && s !== 'skill' && s !== 'attack') this.playAct('idle', { key: 'hover' }); // 飛行獸形（敖丙）：移動、待機都是同一段飛行動作，不加速、不切換
    else if (h.grounded === false && s !== 'skill' && s !== 'attack') this.playAct('jump', { loop: false, at: 0.15 });
    else if (s === 'attack') { // 三段普攻：模型有 Combo1～3 就每段播不同動作（對齊出手時間），沒有就用同一段 Attack
      const A = h.combo[h.comboIdx], ck = 'combo' + (h.comboIdx + 1), c = (FS_ANIM[this.id] || {})[ck];
      if (c && this.asset.clips[c.clip]) this.playAct(ck, { loop: false, ts: Math.min(1.6, Math.max(0.8, (c.hit || A.hitEnd) / A.hitEnd)), key: 'atk' + h.actionId, fade: 0.06 });
      else this.playAct('attack', { loop: false, ts: Math.max(1, 0.95 / A.dur), key: 'atk' + h.actionId, fade: 0.08 }); }
    else if (s === 'skill') {
      const S = h.skill;
      if (S.act) this.playAct(S.act, { loop: false, key: 'sk' + h.actionId }); // 技能指定動作（例：獸神化大招用 Howl）
      else if (S.dash && h.gliding) { this.playAct('idle', { key: 'glide' }); lean = 0.3; } // 風火輪衝刺：站在輪上不跑
      else if (S.dash) { this.playAct('dash', { key: 'dash' + h.actionId }); lean = 0.35; }
      else if (S.ring && FS_ANIM[this.id] && FS_ANIM[this.id].ring && this.asset.clips[FS_ANIM[this.id].ring.clip]) this.playAct('ring', { loop: false, key: 'ring' + h.actionId }); // 神化哪吒：擲乾坤圈動作
      else if (S.multiHit) { this.playAct('spin', { loop: false, key: 'sk' + h.actionId }); spin = S.noSpin ? 0 : Math.min(1, Math.max(0, (h.t - S.hitStart) / (S.hitEnd - S.hitStart))) * Math.PI * 4; } // noSpin：甩尾等自帶動作的技能不整隻轉圈
      else this.playAct('skill', { loop: false, ts: Math.max(0.8, 0.9 / S.dur), key: 'sk' + h.actionId });
    } else if (s === 'transform') this.playAct('transform', { loop: false, key: 'tf' + h.actionId });
    else if (s === 'dodge') { this.playAct('dodge'); lean = 0.45; }
    else if (s === 'hurt') { if (this.lastState !== 'hurt') this.hurtN = (this.hurtN || 0) + 1; this.playAct('hurt', { loop: false, key: 'hurt' + this.hurtN }); }
    else if (s === 'move' && h.gliding) { this.playAct('idle', { key: 'glide' }); lean = 0.2; } // 哪吒神化奔跑：踩風火輪滑行，腳步不動
    else if (s === 'move') { const sp = h.speedNow; if (sp > 6 && h.running !== false) { this.playAct('run', { ts: sp / 7.6 }); lean = 0.14; } else this.playAct('walk', { ts: Math.max(0.5, sp / 4.2) }); }
    else this.playAct('idle', { ts: h.blocking ? 0.3 : 1, key: h.blocking ? 'block' : 'idle' });
    this.lastState = s;
    this.pivot.rotation.x += (lean - this.pivot.rotation.x) * Math.min(1, dt * 12); this.pivot.rotation.y = spin;
    this.update(dt); this.aimSpear(h, dt);
  }
}
// 建立一個 GlbView（需先 preload；失敗回傳 null）
const weaponAssets = new Map(); // 已載入的武器模型（同步取用）
// 之後才掛武器（武器模型還沒載入時用）：載好後掛到該模型的武器骨頭上
export async function attachWeapon(view, w) { if (!view || !w || view.spear) return; if (typeof w === 'string' && w.startsWith('wpn_') && !weaponAssets.has(w)) { try { weaponAssets.set(w, await loadModel(w)); } catch (e) { w = MODELS[w].kind === 'fan' ? false : MODELS[w].kind; } } const b = view.bones[(MODELS[view.id] || {}).weapon]; if (w && b && !view.spear) view.attachSpear(b, false, w); }
export async function makeView(id, opts) {
  try { const w = opts && opts.weapon; if (typeof w === 'string' && w.startsWith('wpn_') && !weaponAssets.has(w)) { try { weaponAssets.set(w, await loadModel(w)); } catch (e) { opts = { ...opts, weapon: MODELS[w].kind === 'fan' ? false : MODELS[w].kind }; } } // 武器模型載入失敗：改用程序化武器
    const a = await loadModel(id); return new GlbView(id, a, opts); } catch (e) { console.warn('[makeView] ' + id + ' 載入失敗：', e && e.message, e && e.stack); return null; } }
export { angDiff };
