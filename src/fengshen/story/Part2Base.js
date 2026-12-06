// 第二部「封神大劫」劇情（第六～十關）：共用流程 Part2Story（開場 → 三區 → Boss 登場 → 戰鬥 → 結尾），各關只寫台詞與特殊機制。
// 同行：楊戩、妲己（淨化後加入）、哪吒、雷震子中，主角以外的三人。
//   第六關 金雞嶺・孔宣（五色神光：要繞背攻擊）　第七關 十絕陣・聞太師（4 座陣眼護體）
//   第八關 九曲黃河陣・三霄娘娘（三位同時）　第九關 誅仙陣（誅仙四劍同時、各守一門）　第十關 封神台・通天教主（三階段、最終章）
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
export { sleep };
import { Demon } from '../entities/Demon.js';
import { SPAWN_P2 } from '../world/Part2Base.js';

export const V = (x, z) => new THREE.Vector3(x, 0, z);

export class Part2Story extends StoryBase {
  constructor(game, cfg, key, title, suffix, maxTeam = 3) {
    super(game, cfg, key); this.title = title; this.bgmSuffix = suffix;
    const B = cfg.boss; this.beaconPos = { x: B.pos[0], z: B.pos[1] + 14 };
    this.team = this.party(['yangjian', 'daji', 'nezha', 'aobing', 'leizhenzi'], maxTeam); this.names = this.team.map((t) => t[1]); // 第十關全員到齊（4 名夥伴）
  }
  N(i) { return this.names[i % this.names.length]; }
  // 開場：載入夥伴、結界、鏡頭俯瞰
  *opening(focusZ = 30) {
    const g = this.g, h = g.hero; this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN_P2); h.yaw = Math.PI; g.cam.yaw = 0;
    this.barriers = this.cfg.areas.map((a) => this.makeBarrier(a.barrierZ));
    const assets = []; for (const [id] of this.team) assets.push(yield* this.asset(id));
    this.allyList = this.team.map(([id, name], i) => { const a = this.addAlly(id, assets[i], [-2.2, 2.2, -1.2, 1.2][i], [56.5, 56.5, 58.5, 58.5][i], name); a.yaw = Math.PI; return a; });
    this.banner(this.title, 2.4);
    this.cam = { focus: V(0, focusZ), yaw: 0.15, dist: 24, pitch: 0.42, look: 2 };
    yield sleep(1.8);
    this.cam = { focus: V(0, 54), yaw: Math.PI + 0.3, dist: 8, pitch: 0.2, look: 1.4 };
  }
  go() { for (const a of this.allyList) a.active = true; this.banner(this.names.join('、') + ' 同行', 1.6); this.setCutscene(false); this.freeze = false; this.g.cam.yaw = 0; }
  // 三區＋前往 Boss
  *areas(between = []) {
    const g = this.g, h = g.hero, C = this.cfg.boss;
    for (let i = 0; i < this.cfg.areas.length; i++) { if (between[i]) this.bark(...between[i]); yield* this.runArea(i); }
    this.phase = 'travel'; h.spawn.set(C.checkpoint[0], 0, C.checkpoint[1]);
    this.setObjective(this.travelText || '前往陣心'); this.showBeacon(true);
    yield () => h.alive && h.pos.z < C.trigger;
  }
  // Boss 登場前：主角走位、夥伴就位
  *bossStage(camDist = 17) {
    const g = this.g, h = g.hero, C = this.cfg.boss;
    this.showBeacon(false); this.setObjective(''); this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    const BP = V(C.pos[0], C.pos[1]); this.clearNear(BP.x, BP.z, 40);
    this.allyList.forEach((a, i) => { a.pos.set([-3, 3, -1.5, 1.5][i], 0, C.trigger - [4, 4, 2, 2][i]); a.fs.state = 'idle'; a.yaw = Math.PI; });
    this.stepCmd = { to: V(0, C.trigger - 8) };
    this.cam = { focus: V(0, BP.z + 6), yaw: 0.35, dist: camDist, pitch: 0.22, look: 3 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI; return BP;
  }
  heroCam() { this.cam = { focus: this.g.hero.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 }; }
  bossCam(p, dist = 12, look = 3) { this.cam = { focus: p, yaw: 0.3, dist, pitch: 0.14, look }; }
  *ending(lines, bannerText) {
    const g = this.g, W = g.world; if (W.calm) W.calm();
    this.setCutscene(true); this.freeze = true; this.heroCam(); this.cam.dist = 7;
    for (const [who, text, side] of lines) yield this.say(who, text, side || (who === this.P ? 'l' : 'r'));
    if (bannerText) { this.banner(bannerText, 2.4); yield sleep(1.8); }
    this.finish();
  }
}

