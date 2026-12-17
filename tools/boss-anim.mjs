// Boss 動作產生器：G:\神話封神Boss 的 Meshy 模型只有綁骨、沒有動作。
// 依骨架自動判斷部位（人形：腿／脊椎／頭／雙臂；橫向身軀：四足或鳥），用「世界座標下的旋轉」做關鍵影格，
// 寫成 Idle／Walk／Run／Attack／Attack2／Cast／Roar／Hit／Death 動作片段，每隻 Boss 依風格（style）有不同招式姿勢。
// 用法：node tools/boss-anim.mjs <輸入.glb> <輸出.glb> <style>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const FPS = 30;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const AX = { x: V(1, 0, 0), y: V(0, 1, 0), z: V(0, 0, 1) };
const Q = (axis, deg) => new THREE.Quaternion().setFromAxisAngle(typeof axis === 'string' ? AX[axis] : axis.clone().normalize(), deg * Math.PI / 180);
const mul = (...qs) => qs.reduce((a, b) => a.multiply(b), new THREE.Quaternion());
const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
// 分段關鍵值：keys = [[t, v], ...] → 平滑插值
const K = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, a] = keys[i - 1], [t1, b] = keys[i]; return a + (b - a) * ease((t - t0) / (t1 - t0)); } return keys[keys.length - 1][1]; };

export async function animate(inPath, outPath, style = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(inPath); const root = doc.getRoot();
  const skins = root.listSkins(); const J = skins.reduce((a, s) => a.concat(s.listJoints()), []); const JS = new Set(J);
  // 世界矩陣（綁骨姿勢）
  const W = new Map(), parent = new Map();
  const walk = (n, pm, p) => { const m = new THREE.Matrix4().multiplyMatrices(pm, new THREE.Matrix4().fromArray(n.getMatrix())); W.set(n, m); parent.set(n, p); n.listChildren().forEach((c) => walk(c, m, n)); };
  root.listScenes()[0].listChildren().forEach((n) => walk(n, new THREE.Matrix4(), null));
  const P = (n) => new THREE.Vector3().setFromMatrixPosition(W.get(n));
  const WQ = (n) => { const q = new THREE.Quaternion(); W.get(n).decompose(new THREE.Vector3(), q, new THREE.Vector3()); return q; };
  const kids = (n) => n.listChildren().filter((c) => JS.has(c));
  const sub = (n) => [n, ...kids(n).flatMap(sub)];
  const R = J.find((j) => !JS.has(parent.get(j))) || J[0];
  const r0 = P(R), cx = r0.x;
  let top = 0; for (const j of J) top = Math.max(top, P(j).y);
  const H = Math.max(top, 1.5);
  // ---- 部位判斷 ----
  const minY = (n) => Math.min(...sub(n).map((j) => P(j).y));
  // 頭：直立型＝最高的中線骨；橫向＝最前方（+z）的中線高處骨
  const center = J.filter((j) => Math.abs(P(j).x - cx) < 0.12 * H);
  const pathTo = (j) => { const p = []; let n = j; while (n && JS.has(n)) { p.unshift(n); if (n === R) break; n = parent.get(n); } return p; };
  const upright = (style.kind || 'biped') === 'biped';
  let head = upright ? center.reduce((a, b) => (P(b).y > P(a).y ? b : a)) : center.reduce((a, b) => (P(b).z + P(b).y * 0.3 > P(a).z + P(a).y * 0.3 ? b : a));
  // 直立型：頭可能是頭飾或武器尖端；取「經過最多中線骨」的路徑上、離脊椎最近的高處
  let spine = pathTo(head).filter((j) => Math.abs(P(j).x - cx) < 0.12 * H);
  if (upright) { // 去掉手上的武器：頭要在脊椎正上方的鏈上（不經過側邊骨）
    const pure = center.filter((j) => pathTo(j).every((n) => Math.abs(P(n).x - cx) < 0.12 * H));
    head = pure.reduce((a, b) => (P(b).y > P(a).y ? b : a)); spine = pathTo(head);
  }
  const spineSet = new Set(spine);
  // 腳：碰到地面的鏈
  const feet = J.filter((j) => P(j).y < 0.12 * H && !spineSet.has(j));
  const legs = []; const used = new Set();
  for (const f of feet) {
    const chain = []; let n = f; while (n && !spineSet.has(n) && JS.has(n)) { chain.unshift(n); n = parent.get(n); }
    const k = chain[0]; if (!k || used.has(k) || P(k).y < 0.12 * H || P(k).y > r0.y + 0.25 * H || P(f).z < r0.z - 0.35 * H) continue; used.add(k);
    // 腳鏈：沿著往地面最深的子骨
    const L = [k]; let c = k; while (true) { const ks = kids(c); if (!ks.length) break; c = ks.reduce((a, b) => (minY(b) < minY(a) ? b : a)); if (minY(c) > 0.15 * H && P(c).y > P(L[L.length - 1]).y) break; L.push(c); if (L.length >= 5) break; }
    legs.push({ chain: L, side: Math.sign(P(k).x - cx) || 1, front: P(k).z > r0.z + 0.1 * H, x: P(k).x });
  }
  // 手臂（直立型）或翅膀（鳥）：從脊椎往側邊、不落地的鏈，挑最外側
  const lateral = []; const hubs = upright ? spine : J.filter((j) => Math.abs(P(j).x - cx) < 0.1 * H && !legs.some((l) => l.chain.includes(j))); for (const s of hubs) for (const c of kids(s)) { if (spineSet.has(c) || used.has(c)) continue; if (minY(c) < 0.12 * H && !upright) continue; const far = Math.max(...sub(c).map((j) => Math.abs(P(j).x - cx))); if (far > 0.1 * H && Math.abs(P(c).x - cx) < far) lateral.push({ root: c, from: s, far, side: Math.sign(Math.max(...sub(c).map((j) => P(j).x - cx)) + Math.min(...sub(c).map((j) => P(j).x - cx))) }); }
  // 手：有 3 根以上「手指鏈」的骨頭（比挑最外側可靠，袖子、緞帶不會被當成手臂）
  const handOf = (side) => J.filter((j) => !spineSet.has(j) && Math.sign(P(j).x - cx) === side && Math.abs(P(j).x - cx) > 0.08 * H && P(j).y > 0.25 * H && kids(j).length >= 3 && sub(j).length <= 40)
    .map((j) => ({ j, path: pathTo(j) })).filter((o) => o.path.length >= 4 && o.path.some((n) => spineSet.has(n))).sort((a, b) => kids(b.j).length - kids(a.j).length)[0];
  const arms = {}; for (const side of [-1, 1]) { if (upright) { const hnd = handOf(side); if (hnd) { const pth = hnd.path.filter((n) => !spineSet.has(n)); const nxt = (i) => pth[i + 1] || hnd.j;
          let ui = pth.findIndex((n, i) => Math.abs(P(n).x - cx) > 0.04 * H && P(n).distanceTo(P(nxt(i))) > 0.1 * H && n !== hnd.j); if (ui < 0) ui = 0;
          const up = pth[ui]; let fi = pth.findIndex((n, i) => i > ui && P(n).distanceTo(P(up)) > 0.12 * H); if (fi < 0 || pth[fi] === hnd.j) fi = Math.min(ui + 1, pth.length - 1);
          arms[side] = [ui > 0 ? pth[ui - 1] : up, up, pth[fi], hnd.j]; continue; } } const c = lateral.filter((l) => l.side === side).sort((a, b) => b.far - a.far)[0]; if (!c) continue; const L = [c.root]; let n = c.root; while (L.length < 4) { const ks = kids(n); if (!ks.length) break; n = ks.reduce((a, b) => (sub(b).length > sub(a).length ? b : a)); L.push(n); } if (upright && L[1] && Math.abs(P(L[0]).x - cx) > 0.06 * H && P(L[0]).distanceTo(P(L[1])) > 0.1 * H) L.unshift(L[0]); arms[side] = L; } // 沒有鎖骨的骨架：第一根就是上臂
  // 尾巴：往 -z 的中線鏈
  const tailRoot = kids(R).concat(spine.flatMap(kids)).find((c) => !spineSet.has(c) && Math.abs(P(c).x - cx) < 0.1 * H && P(c).z < r0.z - 0.08 * H && minY(c) > 0.1 * H);
  const tail = tailRoot ? sub(tailRoot).filter((j) => Math.abs(P(j).x - cx) < 0.15 * H) : [];
  // style.legs：指定真正的腿（骨鏈第一節的名字）；其他被當成腿的骨鏈（長裙、飄帶）改成裙擺擺動
  let skirtLegs = []; if (style.legs) { const keep = new Set(style.legs); for (let i = legs.length - 1; i >= 0; i--) if (!keep.has(legs[i].chain[0].getName())) { skirtLegs.push(legs[i].chain[0]); legs.splice(i, 1); } }
  let skirtExtra = []; if ((style.kind || 'biped') === 'biped' && legs.length === 1) { skirtExtra = [legs[0].chain[0]]; legs.length = 0; } // 長裙被綁成一條中間的「腿」：當成裙擺擺動
  const nLegs = legs.length, kind = style.kind || 'biped';
  // 長袍下擺（沒有腿骨的模型用下擺擺動代替步伐）
  const armSet = new Set(Object.values(arms).flat()); const legSet = new Set(legs.flatMap((l) => l.chain));
  const skirt = [R, spine[1]].filter(Boolean).flatMap(kids).filter((c) => !spineSet.has(c) && !legSet.has(c) && !armSet.has(c) && P(c).y < r0.y + 0.02 * H && minY(c) > 0.12 * H && c !== tailRoot).concat(skirtExtra, skirtLegs);
  const rest = new Map(J.map((j) => [j, new THREE.Quaternion().fromArray(j.getRotation())]));
  const restT = R.getTranslation();
  const info = { kind, H: +H.toFixed(2), spine: spine.map((j) => j.getName()), head: head.getName(), legs: legs.map((l) => l.chain.map((j) => j.getName()).join('>') + (l.front ? '(前)' : '') + (l.side > 0 ? '+x' : '-x')), arms: Object.fromEntries(Object.entries(arms).map(([k, v]) => [k, v.map((j) => j.getName()).join('>')])), tail: tail.length, skirt: skirt.length };

  // ---- 姿勢工具：每根骨頭在「綁骨世界座標」下的旋轉增量 ----
  // 人形：右手＝-x 邊（模型面向 +z）
  const RS = -1, LS = 1;
  const upDir = (L) => P(L[2] || L[1]).clone().sub(P(L[1])).normalize();
  const aim = (from, to) => new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const armBase = {}; // 手臂放鬆：上臂朝下外側
  for (const side of [-1, 1]) { const L = arms[side]; if (!L || kind !== 'biped' || L.length < 3 || style.hold) continue; const d = upDir(L); armBase[side] = aim(d, V(side * 0.32, -0.94, 0.08)); }
  const pose = (t, clip) => { // 回傳 Map<joint, world delta quat>、rootDY
    const D = new Map(); let dy = 0; const add = (j, q) => { if (!j) return; D.set(j, D.has(j) ? q.clone().multiply(D.get(j)) : q); };
    const C = clip, s = style, T = C.dur, u = t / T, ph = u * Math.PI * 2;
    const sp = spine.slice(1); const chest = sp[Math.max(0, sp.length - 2)], neck = sp[sp.length - 1];
    const bendSpine = (axis, deg) => sp.forEach((j) => add(j, Q(axis, deg / Math.max(1, sp.length))));
    if (kind === 'biped') {
      // 手臂放鬆（所有動作的基礎姿勢）
      for (const side of [-1, 1]) { const L = arms[side]; if (!L || !armBase[side]) continue; add(L[1], armBase[side].clone()); add(L[2], Q('x', -18)); }
      const arm = (side, upper, fore) => { const L = arms[side]; if (!L || style.hold) return; add(L[1], upper); if (fore) add(L[2], fore); };
      const legSwing = (amp, knee) => legs.forEach((l) => { const a = Math.sin(ph + (l.side > 0 ? 0 : Math.PI)) * amp; add(l.chain[0], Q('x', -a)); if (l.chain[1]) add(l.chain[1], Q('x', Math.max(0, Math.sin(ph + (l.side > 0 ? 0 : Math.PI) - 1.2)) * knee)); });
      const sway = (amp) => skirt.forEach((j) => { const p = P(j); add(j, mul(Q('x', amp * Math.sin(ph + (p.x - cx) * 6)), Q('z', amp * 0.5 * Math.cos(ph)))); });
      if (C.name === 'Idle') { sway(2); bendSpine('x', 2 * Math.sin(ph)); add(neck, Q('y', 6 * Math.sin(ph * 0.5))); dy = 0.006 * H * Math.sin(ph); for (const side of [-1, 1]) arm(side, Q('z', side * 3 * Math.sin(ph))); if (s.float) dy += 0.03 * H + 0.02 * H * Math.sin(ph); }
      if (C.name === 'Walk') { sway(legs.length ? 6 : 12); legSwing(s.float ? 8 : 24, s.float ? 10 : 38); dy = -0.012 * H * Math.abs(Math.cos(ph)); bendSpine('y', 6 * Math.sin(ph)); for (const side of [-1, 1]) arm(side, Q('x', side * 18 * Math.sin(ph))); if (s.float) dy += 0.03 * H; }
      if (C.name === 'Run') { sway(legs.length ? 10 : 20); legSwing(s.float ? 12 : 42, s.float ? 15 : 70); dy = -0.025 * H * Math.abs(Math.cos(ph)); bendSpine('x', 14); bendSpine('y', 9 * Math.sin(ph)); for (const side of [-1, 1]) arm(side, Q('x', side * 34 * Math.sin(ph)), Q('x', -40)); if (s.float) dy += 0.03 * H; }
      if (C.name === 'Attack' || C.name === 'Attack2') {
        const a = C.name === 'Attack' ? s.attack : s.attack2; // 蓄力 0～0.38、出手 0.38～0.5、收招
        const wind = K([[0, 0], [0.38, 1], [0.48, 1], [0.6, 0], [1, 0]], u), hit = K([[0, 0], [0.38, 0], [0.5, 1], [0.7, 1], [1, 0]], u);
        if (a === 'slash' || a === 'staff') { // 右手高舉後劈下、身體扭轉
          arm(RS, mul(Q('x', -150 * wind + 60 * hit), Q('z', RS * -30 * wind)), Q('x', -40 * wind)); bendSpine('y', 25 * wind - 30 * hit); bendSpine('x', -8 * wind + 18 * hit); arm(LS, Q('x', 20 * wind - 25 * hit));
          legs.forEach((l) => add(l.chain[0], Q('x', (l.side === RS ? -20 : 10) * hit)));
        } else if (a === 'dual') { // 雙鞭：雙手高舉同時砸下
          for (const side of [-1, 1]) arm(side, mul(Q('x', -160 * wind + 70 * hit), Q('z', side * -15 * wind)), Q('x', -30 * wind)); bendSpine('x', -12 * wind + 26 * hit); dy = -0.03 * H * hit;
        } else if (a === 'fan') { // 羽扇橫掃：右手由外往內水平揮
          arm(RS, mul(Q('y', RS * -70 * wind + RS * 110 * hit), Q('x', -70 * (wind + hit) / 1.0)), Q('x', -20)); bendSpine('y', RS * -20 * wind + RS * 30 * hit); arm(LS, Q('x', -30 * hit));
        } else if (a === 'push') { // 雙掌前推（法寶）
          for (const side of [-1, 1]) arm(side, mul(Q('x', -40 * wind - 55 * hit), Q('z', side * 10 * wind)), Q('x', -70 * wind + 60 * hit)); bendSpine('x', -10 * wind + 16 * hit);
        } else if (a === 'raise') { // 單手高舉法寶（左手）再前壓
          arm(LS, mul(Q('x', -170 * wind + 90 * hit), Q('z', LS * -10 * wind)), Q('x', -20 * wind)); arm(RS, Q('x', -30 * hit)); bendSpine('x', -10 * wind + 15 * hit);
        } else if (a === 'strum') { // 琵琶撥弦：右手抱琴不動，左手先收到琴弦前、再往外一揮（音波）
          arm(LS, mul(Q('y', LS * (-80 * wind + 75 * hit)), Q('x', -30 * wind - 60 * hit)), Q('x', -85 * wind + 60 * hit)); arm(RS, Q('x', -12 * wind)); bendSpine('y', LS * (-14 * wind + 20 * hit)); bendSpine('x', 8 * hit);
        } else if (a === 'raiseR') { // 右手把法寶（琵琶）高舉過頭再往前壓
          arm(RS, mul(Q('x', -165 * wind + 85 * hit), Q('z', RS * -12 * wind)), Q('x', -20 * wind)); arm(LS, mul(Q('x', -40 * hit), Q('z', LS * 25 * hit))); bendSpine('x', -12 * wind + 16 * hit);
        } else if (a === 'thrust') { // 劍指前刺
          arm(RS, Q('x', -60 * wind - 30 * hit), Q('x', -90 * wind + 85 * hit)); bendSpine('y', 20 * wind - 25 * hit); bendSpine('x', 18 * hit); legs.forEach((l) => add(l.chain[0], Q('x', (l.side === RS ? -28 : 14) * hit)));
        }
        if (style.hold) { // 法寶／兵器綁在身上（不跟手走）：用全身轉身、前傾、踏步出招，兵器跟著身體一起揮
          const tw = C.name === 'Attack' ? 1 : -0.6; add(R, mul(Q('y', tw * (32 * wind - 55 * hit)), Q('x', -6 * wind + 14 * hit))); bendSpine('y', tw * (18 * wind - 25 * hit)); bendSpine('x', -12 * wind + 20 * hit);
          legs.forEach((l) => add(l.chain[0], Q('x', (l.side === RS ? -22 : 12) * hit))); dy = (s.float ? 0.03 * H : 0) + 0.05 * H * wind - 0.03 * H * hit; }
        add(neck, Q('x', -6 * wind + 8 * hit));
      }
      if (C.name.startsWith('Combo')) { // 主角三段普攻：一段橫掃（右→左）、二段回斬（左上→右下）、三段弓步突刺
        const n = +C.name[5], tm = C.tm, w = K([[0, 0], [tm[0], 1], [tm[1], 1], [tm[2], 0], [C.dur, 0]], t), h = K([[0, 0], [tm[1], 0], [tm[2], 1], [tm[3], 1], [C.dur, 0]], t);
        const relax = V(-0.32, -0.94, 0.08).normalize(); const dir = (yaw, pit) => { const a = yaw * Math.PI / 180, b = pit * Math.PI / 180; return V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); };
        const mix3 = (b0, wv, hv) => b0 + (wv - b0) * w + (hv - b0) * h; const ry = -76, rp = -70; // 放鬆手臂的方向（偏航／俯仰）
        const armTo = (side, yw, pw, ys, ps, ew, es) => { const L = arms[side]; if (!L || !armBase[side] || s.dbg === 'noarm') return; const rl = V(side * 0.32, -0.94, 0.08).normalize(); const y = mix3(side * -ry, yw, ys), pt = mix3(rp, pw, ps); add(L[1], aim(rl, dir(y, pt))); if (L[2]) add(L[2], Q('x', -mix3(0, ew, es))); };
        const legTo = (side, fw, fs, kw, ks) => (s.dbg === 'noleg' ? [] : legs).filter((l) => l.side === side).forEach((l) => { add(l.chain[0], Q('x', -mix3(0, fw, fs))); if (l.chain[1]) add(l.chain[1], Q('x', mix3(0, kw, ks))); });
        if (n === 1) { armTo(RS, -110, 5, 55, -5, 35, 5); armTo(LS, 55, -45, 30, -55, 30, 20); bendSpine('y', -32 * w + 34 * h); bendSpine('x', 4 * w + 8 * h); legTo(RS, -10, 5, 10, 15); legTo(LS, 18, 10, 20, 15); dy = -0.025 * H * (w + h); }
        if (n === 2) { armTo(RS, 70, 40, -85, -20, 80, 5); armTo(LS, -20, -40, 70, -35, 50, 10); bendSpine('y', 36 * w - 36 * h); bendSpine('x', -8 * w + 14 * h); legTo(RS, 5, 28, 10, 30); legTo(LS, -5, -12, 10, 5); dy = -0.02 * H * w - 0.035 * H * h; }
        if (n === 3) { armTo(RS, -150, -45, 0, 2, 95, 0); armTo(LS, 15, 0, 95, -35, 15, 10); bendSpine('y', -40 * w + 18 * h); bendSpine('x', -6 * w + 20 * h); legTo(LS, 15, 50, 30, 60); legTo(RS, -8, -30, 25, 10); dy = -0.04 * H * w - 0.09 * H * h; }
        add(neck, Q('y', -mix3(0, n === 2 ? 20 : -20, n === 1 ? 10 : 0)));
      }
      if (C.name === 'Cast' && style.hold) { const k = K([[0, 0], [0.35, 1], [0.8, 1], [1, 0]], u); add(R, Q('y', 360 * K([[0, 0], [0.2, 0], [0.7, 1], [1, 1]], u) * (s.spin ? 1 : 0) + 20 * Math.sin(u * Math.PI * 2) * k)); bendSpine('x', -12 * k); add(neck, Q('x', -14 * k)); dy = (s.float ? 0.03 * H : 0) + 0.08 * H * k; }
      else if (C.name === 'Cast') { // 施法：雙手張開上舉、仰頭
        const k = K([[0, 0], [0.35, 1], [0.8, 1], [1, 0]], u); const pulse = 1 + 0.06 * Math.sin(u * Math.PI * 8) * k;
        for (const side of [-1, 1]) arm(side, mul(Q('z', side * -100 * k * pulse), Q('x', -30 * k)), Q('x', 10 * k)); bendSpine('x', -12 * k); add(neck, Q('x', -14 * k)); if (s.float) dy = 0.03 * H + 0.06 * H * k;
      }
      if (C.name === 'Roar') { const k = K([[0, 0], [0.3, 1], [0.8, 1], [1, 0]], u); const sh = Math.sin(u * Math.PI * 20) * 2 * k; for (const side of [-1, 1]) arm(side, mul(Q('z', side * -75 * k), Q('x', 20 * k)), Q('x', -50 * k)); bendSpine('x', -16 * k + sh); add(neck, Q('x', -20 * k)); }
      if (C.name === 'Hit') { const k = K([[0, 0], [0.18, 1], [1, 0]], u); bendSpine('x', -16 * k); add(neck, Q('x', -14 * k)); for (const side of [-1, 1]) arm(side, Q('z', side * -25 * k)); dy = -0.02 * H * k; }
      if (C.name === 'Death') { const k = K([[0, 0], [0.25, 0.3], [0.85, 1], [1, 1]], u); add(R, Q('x', -82 * k)); dy = -(r0.y - 0.13 * H) * K([[0, 0], [0.3, 0.2], [0.85, 1], [1, 1]], u); legs.forEach((l) => { add(l.chain[0], Q('x', -25 * k)); if (l.chain[1]) add(l.chain[1], Q('x', 40 * k)); }); for (const side of [-1, 1]) arm(side, Q('z', side * -60 * k)); add(neck, Q('x', -20 * k)); }
    } else { // ---- 橫向身軀：四足獸／鳥 ----
      const frontLegs = legs.filter((l) => l.front), hind = legs.filter((l) => !l.front);
      const legPh = (l) => (kind === 'quad' ? ((l.side > 0) !== l.front ? 0 : Math.PI) : (l.side > 0 ? 0 : Math.PI));
      const swing = (amp, knee) => legs.forEach((l) => { const a = Math.sin(ph + legPh(l)) * amp; add(l.chain[0], Q('x', -a)); if (l.chain[1]) add(l.chain[1], Q('x', (l.front ? -1 : 1) * Math.max(0, Math.sin(ph + legPh(l) - 1.2)) * knee)); });
      const wings = Object.values(arms); const wing = (deg, fold) => wings.forEach((L, i) => { const side = Math.sign(P(L[1] || L[0]).x - cx) || 1; add(L[0], Q('z', side * deg)); if (L[1]) add(L[1], Q('z', side * fold)); });
      const tailSway = (deg, f = 1) => tail.forEach((j, i) => add(j, Q('y', deg * Math.sin(ph * f - i * 0.6) / Math.max(1, tail.length) * 2)));
      const headLook = (pitch, yaw = 0) => { const n = spine.length; spine.slice(Math.max(1, n - 3)).forEach((j) => add(j, mul(Q('x', pitch / 3), Q('y', yaw / 3)))); };
      if (C.name === 'Idle') { dy = 0.008 * H * Math.sin(ph); headLook(4 * Math.sin(ph), 10 * Math.sin(ph * 0.5)); tailSway(14); if (kind === 'bird') wing(-6 + 4 * Math.sin(ph), 4 * Math.sin(ph)); }
      if (C.name === 'Walk') { swing(kind === 'bird' ? 22 : 20, 30); dy = -0.01 * H * Math.abs(Math.cos(ph)); headLook(5 * Math.sin(ph * 2)); tailSway(18); if (kind === 'bird') wing(-8 + 6 * Math.sin(ph), 6); }
      if (C.name === 'Run') { if (kind === 'quad') { legs.forEach((l) => { const a = Math.sin(ph + (l.front ? 0 : Math.PI * 0.7)) * 38; add(l.chain[0], Q('x', -a)); if (l.chain[1]) add(l.chain[1], Q('x', (l.front ? -1 : 1) * Math.max(0, Math.sin(ph + (l.front ? 0 : 2.2) - 1)) * 50)); }); add(R, Q('x', 6 * Math.sin(ph))); dy = 0.03 * H * Math.max(0, Math.sin(ph)); } else { swing(36, 45); wing(-25 + 30 * Math.sin(ph * 2), 15); dy = 0.02 * H * Math.abs(Math.sin(ph)); } headLook(-8); tailSway(10, 2); }
      if (C.name === 'Attack' || C.name === 'Attack2') {
        const wind = K([[0, 0], [0.38, 1], [0.48, 1], [0.6, 0], [1, 0]], u), hit = K([[0, 0], [0.38, 0], [0.5, 1], [0.7, 1], [1, 0]], u);
        if (C.name === 'Attack' && kind === 'quad') { // 人立而起再前撲重踏
          add(R, Q('x', -28 * wind + 10 * hit)); dy = 0.12 * H * wind; frontLegs.forEach((l) => { add(l.chain[0], Q('x', -70 * wind + 30 * hit)); if (l.chain[1]) add(l.chain[1], Q('x', -60 * wind)); }); hind.forEach((l) => add(l.chain[0], Q('x', 25 * wind))); headLook(-20 * wind + 25 * hit);
        } else if (kind === 'quad') { // 低頭衝撞／咬
          add(R, Q('x', 6 * wind)); headLook(-25 * wind + 45 * hit, 0); frontLegs.forEach((l) => add(l.chain[0], Q('x', 20 * wind - 30 * hit))); dy = -0.03 * H * wind;
        } else { // 鳥：雙翼高展再猛搧、伸頸啄擊
          wing(-60 * wind + 70 * hit, 20 * wind - 30 * hit); headLook(-25 * wind + 40 * hit); add(R, Q('x', -12 * wind + 10 * hit)); dy = 0.05 * H * wind;
        }
        tailSway(20);
      }
      if (C.name.startsWith('Combo')) { // 獸形三段：左爪掃、右爪掃、人立撲咬
        const n = +C.name[5], tm = C.tm, w = K([[0, 0], [tm[0], 1], [tm[1], 1], [tm[2], 0], [C.dur, 0]], t), h = K([[0, 0], [tm[1], 0], [tm[2], 1], [tm[3], 1], [C.dur, 0]], t);
        if (n === 1 || n === 2) { const sd = n === 1 ? 1 : -1; // 出爪那一側（+x＝左）
          frontLegs.filter((l) => l.side === sd).forEach((l) => { add(l.chain[0], mul(Q('z', sd * (35 * w - 30 * h)), Q('x', -75 * w - 35 * h))); if (l.chain[1]) add(l.chain[1], Q('x', -55 * w + 10 * h)); });
          frontLegs.filter((l) => l.side !== sd).forEach((l) => add(l.chain[0], Q('x', 10 * h)));
          add(R, mul(Q('y', sd * (22 * w - 28 * h)), Q('z', sd * (-8 * w + 6 * h)), Q('x', -10 * w + 6 * h))); headLook(-12 * w + 18 * h, sd * (-15 * w + 20 * h)); dy = 0.03 * H * w;
        } else { // 人立而起、雙爪撲下咬擊
          add(R, Q('x', -20 * w + 12 * h)); dy = 0.06 * H * w - 0.03 * H * h; frontLegs.forEach((l) => { add(l.chain[0], Q('x', -50 * w - 40 * h)); if (l.chain[1]) add(l.chain[1], Q('x', -45 * w + 20 * h)); }); hind.forEach((l) => add(l.chain[0], Q('x', 28 * w - 20 * h))); headLook(-25 * w + 35 * h);
        }
        tailSway(14 + 20 * h, 2);
      }
      if (C.name === 'Cast') { const k = K([[0, 0], [0.35, 1], [0.8, 1], [1, 0]], u); headLook(-30 * k); add(R, Q('x', -10 * k)); if (kind === 'bird') { wing(-70 * k, -10 * k); tail.forEach((j) => add(j, Q('x', -30 * k / Math.max(1, tail.length) * 3))); } else { frontLegs.forEach((l) => add(l.chain[0], Q('x', -20 * k))); } dy = 0.04 * H * k; }
      if (C.name === 'Roar') { const k = K([[0, 0], [0.3, 1], [0.8, 1], [1, 0]], u); headLook(-35 * k + Math.sin(u * Math.PI * 20) * 3 * k); add(R, Q('x', -12 * k)); if (kind === 'bird') wing(-80 * k, -15 * k); tailSway(25, 3); }
      if (C.name === 'Hit') { const k = K([[0, 0], [0.18, 1], [1, 0]], u); add(R, Q('x', -10 * k)); headLook(-18 * k); dy = -0.02 * H * k; }
      if (C.name === 'Death') { const k = K([[0, 0], [0.3, 0.3], [0.85, 1], [1, 1]], u); add(R, Q('z', 80 * k)); dy = -(r0.y - 0.22 * H) * K([[0, 0], [0.3, 0.2], [0.85, 1], [1, 1]], u); legs.forEach((l) => add(l.chain[0], Q('x', (l.front ? -20 : 20) * k))); headLook(15 * k); if (kind === 'bird') wing(30 * k, 20 * k); }
    }
    return { D, dy };
  };
  // ---- 寫入動作片段 ----
  const clips = [
    { name: 'Idle', dur: 2.4, loop: true }, { name: 'Walk', dur: 1.1, loop: true }, { name: 'Run', dur: 0.66, loop: true },
    { name: 'Attack', dur: 1.2 }, { name: 'Attack2', dur: 1.2 }, { name: 'Cast', dur: 1.5 }, { name: 'Roar', dur: 1.6 }, { name: 'Hit', dur: 0.55 }, { name: 'Death', dur: 1.8 },
    // 主角三段普攻（tm＝蓄力完成、出手開始、出手結束、收招開始，單位秒；對照 FS_COMBO 的 hitStart／hitEnd）
    { name: 'Combo1', dur: 0.62, tm: [0.08, 0.1, 0.23, 0.36] }, { name: 'Combo2', dur: 0.64, tm: [0.08, 0.1, 0.25, 0.38] }, { name: 'Combo3', dur: 0.85, tm: [0.15, 0.18, 0.32, 0.5] },
  ].filter((c) => style.clips ? style.clips.includes(c.name) : !c.name.startsWith('Combo'));
  for (const a of root.listAnimations()) if (clips.some((c) => c.name === a.getName())) a.dispose(); // 重做同名動作時先移除舊的
  const buf = root.listBuffers()[0] || doc.createBuffer();
  const PM = parent.get(R) ? W.get(parent.get(R)) : new THREE.Matrix4(); const PINV = new THREE.Matrix3().setFromMatrix4(PM).invert();
  const animated = J; const WQc = new Map(J.map((j) => [j, WQ(j)]));
  for (const C of clips) {
    const n = Math.round(C.dur * FPS) + 1, times = new Float32Array(n);
    const rot = new Map(animated.map((j) => [j, new Float32Array(n * 4)])); const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * C.dur; times[i] = t;
      const tt = C.loop && i === n - 1 ? 0 : t; const { D, dy } = pose(tt, C);
      for (const j of animated) { const Wr = WQc.get(j), d = D.get(j); const q = rest.get(j).clone(); if (d) q.multiply(Wr.clone().invert().multiply(d).multiply(Wr)); q.normalize(); rot.get(j).set([q.x, q.y, q.z, q.w], i * 4); }
      const ld = V(0, dy, 0).applyMatrix3(PINV); pos.set([restT[0] + ld.x, restT[1] + ld.y, restT[2] + ld.z], i * 3);
    }
    const anim = doc.createAnimation(C.name);
    const tIn = doc.createAccessor().setArray(times).setType('SCALAR').setBuffer(buf);
    for (const j of animated) {
      const out = doc.createAccessor().setArray(rot.get(j)).setType('VEC4').setBuffer(buf);
      const sm = doc.createAnimationSampler().setInput(tIn).setOutput(out).setInterpolation('LINEAR');
      anim.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(j).setTargetPath('rotation').setSampler(sm));
    }
    const pOut = doc.createAccessor().setArray(pos).setType('VEC3').setBuffer(buf);
    const ps = doc.createAnimationSampler().setInput(tIn).setOutput(pOut).setInterpolation('LINEAR');
    anim.addSampler(ps).addChannel(doc.createAnimationChannel().setTargetNode(R).setTargetPath('translation').setSampler(ps));
  }
  await io.write(outPath, doc);
  return info;
}
if (process.argv[1].endsWith('boss-anim.mjs')) { const info = await animate(process.argv[2], process.argv[3], JSON.parse(process.argv[4] || '{}')); console.log(JSON.stringify(info)); }
