// 近戰命中、投射物、戰鬥特效（P3）
// 命中規則：攻擊窗內以扇形掃掠（距離 ≤ 攻擊距離＋目標半徑、角度在扇形內），每次揮擊對同一目標只命中一次（hitSet）。
import * as THREE from 'three';
import { calcDamage, FS_PLAYER, FS_FX, hex } from '../config.js';
import { Vfx } from './Vfx.js';
import { PixelFx } from './PixelFx.js';
import { VfxHD } from '../render/VfxHD.js';
const soulFx = (hero) => FS_FX.souls[hero.soul.id] || FS_FX.souls.yangjian;

const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

export function sweep(pos, yaw, range, arcDeg, targets, hitSet, onHit) {
  const half = arcDeg * Math.PI / 360;
  for (const t of targets) {
    if (!t.alive || hitSet.has(t)) continue;
    const dx = t.pos.x - pos.x, dz = t.pos.z - pos.z, d = Math.hypot(dx, dz);
    if (d > range + t.radius) continue;
    if (Math.abs((t.pos.y || 0) - pos.y) > 2.5) continue;
    if (arcDeg < 360 && d > t.radius + 0.4 && Math.abs(angDiff(Math.atan2(dx, dz), yaw)) > half) continue;
    hitSet.add(t); onHit(t);
  }
}

// 投射物：主角氣勁波（穿透）、鬼火的幽冥火球
export class Combat {
  constructor(scene, fx, g) {
    this.scene = scene; this.fx = fx; this.g = g; this.list = [];
    this.waveGeo = new THREE.TorusGeometry(1, 0.12, 6, 24, Math.PI); this.waveMat = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    this.orbGeo = new THREE.SphereGeometry(1, 10, 8); this.orbMat = new THREE.MeshBasicMaterial({ color: 0x7fc8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  }
  heroWave(hero, S) {
    const P = S.projectile, mesh = new THREE.Mesh(this.waveGeo, this.waveMat); mesh.scale.setScalar(P.radius * FS_FX.human.waveScale); this.waveMat.color.setHex(hex(FS_FX.human.wave));
    const dir = new THREE.Vector3(Math.sin(hero.yaw), 0, Math.cos(hero.yaw)), el = soulFx(hero).element, hd = this.fx.hd && this.fx.hd.enabled;
    const p = hero.pos.clone().addScaledVector(dir, 1.2); p.y = 1.1; mesh.position.copy(p); mesh.rotation.set(0, hero.yaw, Math.PI / 2); this.scene.add(mesh);
    const b = { team: 0, mesh, pos: p, vel: dir.clone().multiplyScalar(P.speed), life: P.range / P.speed, radius: P.radius, pierce: P.pierce, hit: new Set(), S, src: hero, yaw: hero.yaw };
    if (hd && el === 'thunder') { // 雷震子：雷光波＝從手上射出一道閃電（打中的敵人再各劈一道）
      mesh.visible = false; b.vel.multiplyScalar(4); b.life = P.range / (P.speed * 4); b.bolt = true;
      const from = new THREE.Vector3(hero.pos.x + dir.x * 0.8, 1.5, hero.pos.z + dir.z * 0.8), to = new THREE.Vector3(hero.pos.x + dir.x * P.range, 1.0, hero.pos.z + dir.z * P.range);
      this.fx.hd.lightning(from, to, hex(soulFx(hero).elemColor), { width: 0.22, branches: 4, life: 0.35 }); this.g.shake(0.15);
    } else if (hd && ['yangjian', 'huangtianhua', 'daji', 'aobing'].includes(hero.soul.id)) { // 楊戩（黃天化、妲己、敖丙同款）：氣勁波＝打出一道掌氣，沿途揚起塵土
      mesh.visible = false; b.qi = this.fx.hd.palmQi(0xe8f4ff); this.g.shake(0.12);
    }
    this.list.push(b);
  }
  // 乾坤圈：最近的目標（鎖定優先）
  ringTarget(hero, range = 14) {
    const L = this.g.lock; if (L && L.alive && Math.hypot(L.pos.x - hero.pos.x, L.pos.z - hero.pos.z) < range) return L;
    let best = null, bd = range; for (const e of this.g.enemies) { if (!e.alive || e.T.static) continue; const dx = e.pos.x - hero.pos.x, dz = e.pos.z - hero.pos.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(angDiff(Math.atan2(dx, dz), hero.yaw)) < 1.2) { bd = d; best = e; } }
    return best;
  }
  // 乾坤圈：射出旋轉金環 → 追向目標 → 飛回主角手上（來回都會打到）
  qiankun(hero, S, target, delay = 0) {
    const R = S.ring, mesh = new THREE.Group(), k = hero.divine ? 2 : 1.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42 * k, 0.07 * k, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd34a })); ring.rotation.x = Math.PI / 2; mesh.add(ring);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42 * k, 0.2 * k, 6, 28), new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); halo.rotation.x = Math.PI / 2; mesh.add(halo);
    const dir = target ? new THREE.Vector3(target.pos.x - hero.pos.x, 0, target.pos.z - hero.pos.z).normalize() : new THREE.Vector3(Math.sin(hero.yaw), 0, Math.cos(hero.yaw));
    const p = hero.pos.clone().addScaledVector(dir, 0.8); p.y = 1.2; mesh.position.copy(p); mesh.visible = !delay; this.scene.add(mesh);
    this.list.push({ team: 0, ring: true, mesh, pos: p, vel: dir.multiplyScalar(R.speed), life: 4, t: -delay, out: R.range / R.speed, radius: R.radius * (hero.divine ? 1.3 : 1), hit: new Set(), S, src: hero, target, back: false });
    if (!delay) { this.fx.number(hero.pos, '乾坤圈', 'skillname'); this.fx.sound('orb'); }
  }
  updateRing(b, dt, g) {
    b.t += dt; if (b.t < 0) return false; b.mesh.visible = true; const h = b.src, sp = b.S.ring.speed;
    b.mesh.rotation.y += dt * 24;
    if (!b.back) {
      if (b.target && b.target.alive) { const d = new THREE.Vector3(b.target.pos.x - b.pos.x, 0, b.target.pos.z - b.pos.z); const L = d.length(); if (L < 0.6) { b.back = true; b.hit.clear(); } else b.vel.lerp(d.multiplyScalar(sp / L), Math.min(1, dt * 8)); }
      if (b.t > b.out) { b.back = true; b.hit.clear(); }
    } else { const d = new THREE.Vector3(h.pos.x - b.pos.x, 0, h.pos.z - b.pos.z), L = d.length(); if (L < 1.0) return true; b.vel.copy(d.multiplyScalar(sp * 1.25 / L)); }
    b.pos.addScaledVector(b.vel, dt); b.pos.y = 1.2; b.mesh.position.copy(b.pos);
    if ((b.tc = (b.tc || 0) + 1) % 2 === 0) this.fx.vfx.trail(b.pos, 0xffb03a, 0.9);
    for (const e of g.enemies) {
      if (!e.alive || b.hit.has(e)) continue;
      if (Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < b.radius + e.radius) { b.hit.add(e); h.damageEnemy(e, b.S.mul, b.S, b.vel.clone().normalize(), g); this.fx.spark(b.pos, 0xffd34a, 10); if (e === b.target && !b.back) { b.back = true; b.hit.clear(); b.hit.add(e); } }
    }
    return b.t > b.life;
  }
  // 神化技能：天眼標記（前方錐形內的敵人受傷增加）
  tianyan(hero, S) {
    const M = S.mark, half = M.arcDeg * Math.PI / 360; let n = 0;
    const eye = new THREE.Vector3(hero.pos.x, hero.pos.y + hero.soul.transformed.height * 0.9, hero.pos.z);
    for (const e of this.g.enemies) {
      if (!e.alive) continue; const dx = e.pos.x - hero.pos.x, dz = e.pos.z - hero.pos.z, d = Math.hypot(dx, dz);
      if (d > M.range || Math.abs(angDiff(Math.atan2(dx, dz), hero.yaw)) > half) continue;
      e.markT = M.time; e.markMul = M.mul; n++;
      if (this.fx.hd && this.fx.hd.enabled && soulFx(hero).element === 'thunder') this.fx.hd.lightning(eye, new THREE.Vector3(e.pos.x, 1.2, e.pos.z), hex(soulFx(hero).elemColor), { width: 0.18, branches: 3, life: 0.4 });
      else this.fx.beam(eye, new THREE.Vector3(e.pos.x, 1.2, e.pos.z), hex(soulFx(hero).mark));
    }
    const nm = S.name.slice(0, 2); this.fx.number(hero.pos, n ? `${nm} ×${n}` : nm, 'skillname'); this.fx.cone(hero.pos, hero.yaw, M.range, M.arcDeg, hex(soulFx(hero).mark));
    if (S.ring) { // 哪吒：對被鎖定的敵人各射出一個乾坤圈（沒有目標就往前射一個）
      const T = this.g.enemies.filter((e) => e.alive && e.markT === M.time).sort((a, b) => a.pos.distanceTo(hero.pos) - b.pos.distanceTo(hero.pos)).slice(0, S.ring.max || 3);
      if (T.length) T.forEach((e, i) => this.qiankun(hero, S, e, i * 0.12)); else this.qiankun(hero, S, null);
    }
  }
  // 神化技能：神光斬（前方大範圍光刃）
  shenguang(hero, S) {
    const N = S.nova, hit = new Set();
    sweep(hero.pos, hero.yaw, N.range, N.arcDeg, this.g.enemies, hit, (e) => { const dir = new THREE.Vector3(e.pos.x - hero.pos.x, 0, e.pos.z - hero.pos.z).normalize(); hero.damageEnemy(e, S.mul, S, dir, this.g); });
    const F = soulFx(hero); this.fx.slash(hero.pos, hero.yaw, N.range, N.arcDeg, hex(F.nova1), 1.2, 0.35); this.fx.slash(hero.pos, hero.yaw, N.range * 0.7, N.arcDeg, hex(F.nova2), 1.6, 0.3);
    this.fx.shock(hero.pos, N.range, hex(F.nova1)); this.g.shake(0.6); this.fx.number(hero.pos, S.name, 'skillname');
    // 像素大招特效（依角色屬性）
    const P = this.fx.pfx, f = (d, a = 0) => ({ x: hero.pos.x + Math.sin(hero.yaw + a) * d, y: 0, z: hero.pos.z + Math.cos(hero.yaw + a) * d });
    if (F.element === 'fox') [-0.6, -0.3, 0, 0.3, 0.6].forEach((a, i) => P.play('foxFlame', f(N.range * 0.55, a), { delay: i * 0.05 }));
    else if (F.element === 'fire') P.play('fireRing', f(N.range * 0.35), { size: 1.2 });
    else if (F.element === 'thunder') {
      P.play('thunderclap', f(N.range * 0.4), { size: 1.2 });
      if (this.fx.hd && this.fx.hd.enabled) { const col = hex(F.elemColor); [...hit].slice(0, 8).forEach((e, i) => setTimeout(() => this.fx.hd.skyStrike(e.pos, col, this.fx), i * 60)); for (let k = 0; k < 6; k++) setTimeout(() => this.fx.hd.skyStrike(f(N.range * (0.3 + Math.random() * 0.6), (Math.random() - 0.5) * N.arcDeg * Math.PI / 360), col, this.fx), 40 + k * 70); this.g.shake(0.8); }
      else P.play('thunderStrike', f(N.range * 0.6), { speed: 1.4 });
    }
    else if (F.element === 'earth') { P.play('slam', hero.pos, { size: 1.6 }); [0, 1, 2, 3, 4, 5].forEach((k) => P.play('slam', { x: hero.pos.x + Math.cos(k) * N.range * 0.6, y: 0, z: hero.pos.z + Math.sin(k) * N.range * 0.6 }, { delay: 0.05 * k, size: 0.9 })); this.g.shake(0.6); }
    else if (F.element === 'water') { P.play('splash', f(N.range * 0.4), { size: 1.3 }); [-0.5, 0, 0.5].forEach((a, i) => P.play('geyser', f(N.range * 0.6, a), { delay: i * 0.06, speed: 1.4 })); }
    else P.play('smite', f(N.range * 0.45), { speed: 1.3 });
  }
  // 神化爆發：變身完成時震開周圍敵人
  // 獸神化：突進技終點的環形爆發
  superBlast(hero, S) {
    const hit = new Set(), r = S.superBlast;
    sweep(hero.pos, hero.yaw, r, 360, this.g.enemies, hit, (e) => { const dir = new THREE.Vector3(e.pos.x - hero.pos.x, 0, e.pos.z - hero.pos.z).normalize(); hero.damageEnemy(e, S.mul * 0.7, S, dir, this.g); });
    const F = soulFx(hero); this.fx.shock(hero.pos, r, hex(F.nova2)); this.fx.slash(hero.pos, hero.yaw, r, 360, hex(F.slash), 1.6, 0.3); this.g.shake(0.4);
  }
  burst(hero) {
    const hit = new Set(); const A = { knock: 9, stun: 0.8, heavy: true };
    sweep(hero.pos, hero.yaw, 6, 360, this.g.enemies, hit, (e) => { const dir = new THREE.Vector3(e.pos.x - hero.pos.x, 0, e.pos.z - hero.pos.z).normalize(); hero.damageEnemy(e, 1.0, A, dir, this.g); });
    const F = soulFx(hero); this.fx.shock(hero.pos, 7, hex(F.burst)); this.fx.pillar(hero.pos, hex(F.pillar)); this.g.shake(0.7);
  }
  enemyOrb(e, target, O) {
    const oc = e.T.orbColor ?? (e.T.base ? e.T.color : null), mat = oc != null ? this.orbMat.clone() : this.orbMat; mat.color.setHex(oc != null ? hex(oc) : hex(FS_FX.common.enemyOrb));
    const mesh = new THREE.Mesh(this.orbGeo, mat); mesh.scale.setScalar(O.radius);
    const p = e.pos.clone(); p.y = (e.pos.y || 0) + 1.2;
    const to = new THREE.Vector3(target.pos.x, 1.0, target.pos.z).sub(p).normalize();
    mesh.position.copy(p); this.scene.add(mesh);
    this.list.push({ team: 1, mesh, pos: p, vel: to.multiplyScalar(O.speed), life: O.life, radius: O.radius, atk: e.T.atk, src: e }); if (this.g.coop) this.g.coop.queueOrb(this.list[this.list.length - 1], mat.color.getHex());
  }
  // Boss 火球：指定方向、攻擊力、顏色
  enemyOrbDir(e, dir, O, atk, color) {
    const mat = color ? this.orbMat.clone() : this.orbMat; if (color) mat.color.setHex(color);
    const mesh = new THREE.Mesh(this.orbGeo, mat); mesh.scale.setScalar(O.radius);
    const p = e.pos.clone(); p.y = 1.3; mesh.position.copy(p); this.scene.add(mesh);
    this.list.push({ team: 1, mesh, pos: p, vel: dir.clone().normalize().multiplyScalar(O.speed), life: O.life, radius: O.radius, atk, src: e }); if (this.g.coop) this.g.coop.queueOrb(this.list[this.list.length - 1], mat.color.getHex());
  }
  update(dt, g) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      if (b.ring) { if (this.updateRing(b, dt, g)) { this.scene.remove(b.mesh); this.list.splice(i, 1); } continue; }
      b.life -= dt; b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos);
      if (b.qi) this.fx.hd.updateQi(b.qi, dt, b.pos, b.yaw, this.fx);
      else if (!b.bolt && (b.tc = (b.tc || 0) + 1) % 2 === 0) this.fx.vfx.trail(b.pos, b.mesh.material.color.getHex(), b.radius * 1.8); // 投射物拖尾
      let dead = b.life <= 0;
      if (b.team === 0) {
        for (const e of g.enemies) {
          if (!e.alive || b.hit.has(e)) continue;
          if (Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < b.radius + e.radius) {
            b.hit.add(e); const r = calcDamage(FS_PLAYER.atk, b.S.mul, e.T.def, { crit: FS_PLAYER.crit, critMul: FS_PLAYER.critMul });
            e.takeHit(r.dmg, r.crit, b.vel.clone().normalize(), b.S.knock, b.S.stun, true, g); g.onHeroHit(e, r);
            if (b.bolt) this.fx.hd.lightning(new THREE.Vector3(b.src.pos.x, 1.5, b.src.pos.z), new THREE.Vector3(e.pos.x, 1.1, e.pos.z), hex(soulFx(b.src).elemColor), { width: 0.14, branches: 2, life: 0.28 });
            if (b.qi) { this.fx.vfx.dust(e.pos); this.fx.spark(e.pos, 0xffffff, 6); }
            if (!b.pierce) { dead = true; break; }
          }
        }
        b.mesh.material.opacity = Math.min(0.85, b.life * 2);
      } else {
        for (const h of (g.coop && g.coop.isGuest && g.coop.inRun ? [] : g.players ? g.players() : [g.hero])) { // 連線一般玩家：彈幕只是畫面，傷害由房主判定
          if (h.alive && Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z) < b.radius + h.radius && Math.abs((h.pos.y || 0) + 1 - b.pos.y) < 1.4) { h.receiveHit(b.atk, b.src.pos, g); this.fx.spark(b.pos, 0x7fc8ff, 8); dead = true; break; }
        }
        b.mesh.scale.setScalar(b.radius * (0.9 + Math.sin(b.life * 30) * 0.1));
      }
      if (dead) { this.scene.remove(b.mesh); if (b.qi) this.fx.hd.removeQi(b.qi, this.fx); this.list.splice(i, 1); }
    }
  }
  clear() { for (const b of this.list) { this.scene.remove(b.mesh); if (b.qi) this.fx.hd.removeQi(b.qi); } this.list.length = 0; }
}

// 特效：刀光扇形、火花、浮動傷害數字、合成音效
export class CombatFx {
  constructor(scene, camera) {
    this.scene = scene; this.camera = camera; this.slashes = []; this.sparks = []; this.arcCache = new Map();
    this.sparkGeo = new THREE.TetrahedronGeometry(0.09); this.nums = []; this.numLayer = document.getElementById('dmgLayer');
    this.audio = null; this.volume = 0.7;
    this.vfx = new Vfx(scene); // 粒子技能特效（Kenney Particle Pack 貼圖）
    this.pfx = new PixelFx(scene); // 像素動畫特效（pixelfx）
    this.hd = new VfxHD(scene, camera); // 正式特效：武器拖尾、火花光條、神化法陣、流動光柱
  }
  arcGeo(range, arcDeg) {
    const key = range.toFixed(1) + '|' + arcDeg; let g = this.arcCache.get(key);
    if (!g) { const th = Math.min(Math.PI * 2, arcDeg * Math.PI / 180); g = new THREE.RingGeometry(range * 0.35, range, 24, 1, Math.PI / 2 - th / 2, th); g.rotateX(-Math.PI / 2); this.arcCache.set(key, g); }
    return g;
  }
  slash(pos, yaw, range, arcDeg, color, yMul = 1, life) {
    const C = FS_FX.common; life = life ?? C.slashLife; range *= C.slashScale;
    const m = new THREE.Mesh(this.arcGeo(range, arcDeg), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: C.slashOpacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(pos.x, pos.y + 1.0 * yMul, pos.z); m.rotation.y = yaw + Math.PI; this.scene.add(m); this.slashes.push({ m, t: 0, life, op: Math.min(1, C.slashOpacity + 0.1) });
    this.vfx.slash(pos, yaw, range, arcDeg, color, yMul);
  }
  // 天眼光束
  beam(a, b, color) {
    const d = b.clone().sub(a), len = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.scene.add(m); this.slashes.push({ m, t: 0, life: 0.5, noScale: true, geo: true });
    this.vfx.beamHit(b, color);
  }
  cone(pos, yaw, range, arcDeg, color) { this.slash({ x: pos.x, y: 0.05 - 1, z: pos.z }, yaw, range, arcDeg, color, 1, 0.45); }
  // 地面衝擊環
  shock(pos, range, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.1, pos.z); this.scene.add(m); this.slashes.push({ m, t: 0, life: 0.5, grow: range, geo: true });
    this.vfx.shock(pos, range, color);
  }
  // 神化光柱
  pillar(pos, color) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(pos.x, 20, pos.z); m.visible = !this.hd; this.scene.add(m); this.slashes.push({ m, t: 0, life: 0.9, noScale: true, geo: true, op: 0.4 });
    this.vfx.pillar(pos, color); if (this.hd) this.hd.pillar(pos, color);
  }
  spark(pos, color = 0xffe0a0, n = 6) {
    if (!this.pfx.play(n > 8 ? 'crit' : 'hit', { x: pos.x, y: 0, z: pos.z }, { y: 0.1 })) this.vfx.hit(pos, color, n > 8); else this.vfx.hit(pos, color, false);
    if (this.hd) { this.hd.sparks(pos, color, n); n = 0; }
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.sparkGeo, new THREE.MeshBasicMaterial({ color })); m.position.set(pos.x, (pos.y || 0) + 1.1, pos.z); this.scene.add(m);
      this.sparks.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 6 + 1, (Math.random() - 0.5) * 8), t: 0 });
    }
  }
  number(pos, text, cls) {
    if (!this.numLayer) return; const el = document.createElement('div'); el.className = 'dmg ' + (cls || ''); el.textContent = text; this.numLayer.appendChild(el);
    this.nums.push({ el, p: new THREE.Vector3(pos.x + (Math.random() - 0.5) * 0.6, (pos.y || 0) + 2.2, pos.z), t: 0 });
  }
  update(dt) {
    this.vfx.update(dt); this.pfx.update(dt);
    for (let i = this.slashes.length - 1; i >= 0; i--) { const s = this.slashes[i]; s.t += dt; const k = s.t / s.life; s.m.material.opacity = Math.max(0, (s.op || 0.8) * (1 - k)); if (s.grow) s.m.scale.setScalar(1 + k * s.grow); else if (!s.noScale) s.m.scale.setScalar(1 + s.t * 0.6); if (s.t > s.life) { this.scene.remove(s.m); s.m.material.dispose(); if (s.geo) s.m.geometry.dispose(); this.slashes.splice(i, 1); } }
    for (let i = this.sparks.length - 1; i >= 0; i--) { const s = this.sparks[i]; s.t += dt; s.v.y -= 18 * dt; s.m.position.addScaledVector(s.v, dt); if (s.t > 0.35) { this.scene.remove(s.m); s.m.material.dispose(); this.sparks.splice(i, 1); } }
    const v = new THREE.Vector3();
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i]; n.t += dt; n.p.y += dt * 1.4; v.copy(n.p).project(this.camera);
      if (n.t > 0.8 || v.z > 1) { n.el.remove(); this.nums.splice(i, 1); continue; }
      n.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`; n.el.style.opacity = String(1 - Math.max(0, n.t - 0.5) / 0.3);
    }
  }
  // 合成音效（不需音檔；首次互動後才建立 AudioContext）
  sound(kind) {
    try {
      if (!this.audio) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.audio = new AC(); }
      const a = this.audio, t = a.currentTime, o = a.createOscillator(), gn = a.createGain(); o.connect(gn); gn.connect(a.destination);
      const S = { swing: [380, 120, 0.08, 'sawtooth', 0.05], hit: [180, 60, 0.12, 'square', 0.08], crit: [520, 90, 0.18, 'square', 0.09], skill: [260, 640, 0.25, 'triangle', 0.08], dodge: [600, 300, 0.1, 'sine', 0.05], pickup: [520, 1040, 0.2, 'sine', 0.07], jump: [300, 520, 0.1, 'sine', 0.04], land: [120, 60, 0.08, 'sine', 0.05], hurt: [140, 70, 0.2, 'sawtooth', 0.08], block: [900, 700, 0.06, 'square', 0.05], die: [200, 40, 0.5, 'sawtooth', 0.08], orb: [700, 400, 0.15, 'sine', 0.04], transform: [200, 900, 0.9, 'sawtooth', 0.09], ready: [660, 990, 0.3, 'triangle', 0.07] }[kind];
      if (!S) return; o.type = S[3]; o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
      gn.gain.setValueAtTime(S[4] * this.volume, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + S[2]); o.start(t); o.stop(t + S[2] + 0.02);
    } catch (e) { /* 音效失敗不影響遊戲 */ }
  }
}
