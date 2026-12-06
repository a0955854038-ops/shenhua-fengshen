// 第三關「燕山雷鳴」：雷雨中的山腳荒村 → 雷狼包圍、雷震子從天而降同行 → 荒村／松林古道／雷鳴峽谷三區 → 山頂雷壇 Boss 雷獸夔 → 雷震子正式加入
// 主角是雷震子時，同行夥伴改為哪吒。
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
import { SPAWN3 } from '../world/YanMountain.js';
import { FS_STAGE3 } from '../config.js';

export class Stage3 extends StoryBase {
  constructor(game) {
    super(game, FS_STAGE3, 'stage3');
    const B = FS_STAGE3.boss; this.beaconPos = { x: B.pos[0], z: B.pos[1] + 14 };
    this.isLei = game.soul.id === 'leizhenzi'; this.allyId = this.isLei ? 'nezha_h' : 'leizhenzi_h'; this.allyName = this.isLei ? '哪吒' : '雷震子';
    this.bossName = '雷獸・夔'; this.bgmSuffix = '3';
  }
  *script() {
    const g = this.g, h = g.hero, P = this.P, A = this.allyName, C = this.cfg.boss, V = (x, z) => new THREE.Vector3(x, 0, z), W = g.world;
    // 1. 雷雨中的荒村
    this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN3); h.yaw = Math.PI; g.cam.yaw = 0;
    this.barriers = this.cfg.areas.map((a) => this.makeBarrier(a.barrierZ));
    const aA = yield* this.asset(this.allyId);
    this.banner('第三關・燕山雷鳴', 2.2);
    this.cam = { focus: V(0, 44), yaw: 0.3, dist: 12, pitch: 0.3 };
    yield sleep(1.0);
    if (W.strike) { W.strike(0, 40); W.flash = 1; } g.shake(0.3);
    yield this.say(P, '好重的雷雲……整座山都在發怒。', 'l');
    // 2. 夥伴從天而降（落雷）
    const ally = this.addAlly(this.allyId, aA, 0, 47, A); ally.yaw = 0;
    if (W.strike) { W.strike(0, 47); W.flash = 1; } g.fx.shock(ally.pos, 4, 0xfff36a); g.fx.pillar(ally.pos, 0xfff6b0); g.shake(0.5); g.fx.sound('transform');
    this.cam = { focus: V(0, 50.5), yaw: Math.PI / 2 + 0.35, dist: 7, pitch: 0.22, look: 1.3 };
    yield sleep(0.7);
    if (!this.isLei) {
      yield this.say('雷震子', '小心！山裡的雷狼被妖氣污染了，見人就咬！', 'r');
      yield this.say(P, '你是……？', 'l');
      yield this.say('雷震子', '我是雲中子門下，雷震子。燕山的雷獸「夔」不知被什麼妖氣附身，整座山雷雨不停。', 'r');
      yield this.say('雷震子', '師父命我鎮住牠——你若也是來降妖的，就一起上山吧！', 'r');
      yield this.say(P, '好，一起走。', 'l');
    } else {
      yield this.say('哪吒', '雷震子！你們燕山怎麼整天打雷啊？', 'r');
      yield this.say(P, '是雷獸夔……牠被妲己殘留的妖氣污染了。', 'l');
      yield this.say('哪吒', '又是那隻狐狸！走，我陪你上山！', 'r');
    }
    this.banner(`${A} 加入同行`, 1.8); g.fx.sound('ready');
    ally.active = true; this.setCutscene(false); this.freeze = false; g.cam.yaw = 0;
    // 3. 三個區域
    for (let i = 0; i < this.cfg.areas.length; i++) yield* this.runArea(i);
    this.phase = 'travel'; h.spawn.set(C.checkpoint[0], 0, C.checkpoint[1]);
    this.setObjective('登上山頂雷壇'); this.showBeacon(true);
    yield () => h.alive && h.pos.z < C.trigger;
    // 4. 山頂雷壇：夔伴隨落雷降臨
    this.showBeacon(false); this.setObjective(''); this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    const BP = V(C.pos[0], C.pos[1]); this.clearNear(BP.x, BP.z, 40);
    ally.pos.set(2.6, 0, C.trigger - 4); ally.fs.state = 'idle';
    this.stepCmd = { to: V(-1, C.trigger - 6) };
    this.cam = { focus: V(0, BP.z + 8), yaw: 0.45, dist: 17, pitch: 0.24, look: 3 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI;
    for (let k = 0; k < 3; k++) { if (W.strike) { W.strike(BP.x + (k - 1) * 4, BP.z); W.flash = 1; } g.shake(0.3); yield sleep(0.3); }
    g.fx.pillar(BP, 0xfff36a); g.fx.shock(BP, 9, 0xfff36a); g.fx.sound('transform');
    const bossAsset = yield* this.asset('kui_boss', true); // 夔 GLB（載入失敗時退回程序化模型）
    const boss = this.spawnBoss(C.kind, this.bossName, BP.x, BP.z, bossAsset); boss.roar(2.2);
    this.banner('BOSS　' + this.bossName, 2.4);
    this.cam = { focus: BP, yaw: 0.25, dist: 12, pitch: 0.12, look: 3 };
    yield sleep(1.2);
    yield this.say('雷獸・夔', '（震耳欲聾的雷鳴）', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    yield this.say('雷震子', '就是牠！夔的雷鼓一響，整座燕山都會跟著崩塌！', this.isLei ? 'l' : 'r');
    yield this.say(this.isLei ? '哪吒' : P, '那就在牠擂鼓之前，把牠打倒！', this.isLei ? 'r' : 'l');
    yield* this.fightBoss(boss, C.checkpoint);
    // 5. 雨停、結算
    if (W.calm) W.calm();
    this.setCutscene(true); this.freeze = true; this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6.5, pitch: 0.24, look: 1.3 };
    yield this.say('雷震子', '妖氣散了……夔恢復平靜，雷雨也停了。', this.isLei ? 'l' : 'r');
    if (!this.isLei) {
      yield this.say('雷震子', '謝謝你。師父說過，天下大亂將至——讓我也加入吧！', 'r');
      this.banner('雷震子 正式加入！', 2.2); yield sleep(1.6);
    } else yield this.say('哪吒', '嘿嘿，下次換你來陳塘關幫我！', 'r');
    this.finish();
  }
}
