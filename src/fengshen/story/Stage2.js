// 第二關「東海龍威」：陳塘關城內 → 村民逃回城、哪吒從城牆躍下同行 → 市集／東海之濱／海上棧道三區 → 海上祭台 Boss 東海三太子敖丙 → 哪吒正式加入
// 主角是哪吒時，同行夥伴改為楊戩。
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
import { SPAWN2 } from '../world/EastSeaCoast.js';
const FS_BOSS_MODEL = 'aobing_d';
import { FS_STAGE2 } from '../config.js';

export class Stage2 extends StoryBase {
  constructor(game) {
    super(game, FS_STAGE2, 'stage2');
    const B = FS_STAGE2.boss; this.beaconPos = { x: B.pos[0], z: B.pos[1] + 12 };
    this.isNezha = game.soul.id === 'nezha'; this.allyId = this.isNezha ? 'yangjian_h' : 'nezha_h'; this.allyName = this.isNezha ? '楊戩' : '哪吒';
    this.isAobing = game.soul.id === 'aobing'; this.B = this.isAobing ? '龍族戾氣' : '敖丙'; // 主角是敖丙時：Boss 是他心中被壓抑的龍族戾氣（同第一關妲己的心魔）
    this.bossName = this.isAobing ? '敖丙心魔・龍族戾氣' : '東海三太子・敖丙'; this.bgmSuffix = '2';
  }
  *script() {
    const g = this.g, h = g.hero, P = this.P, A = this.allyName, C = this.cfg.boss, V = (x, z) => new THREE.Vector3(x, 0, z);
    // 1. 城內：村民從城門逃進來
    this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN2); h.yaw = Math.PI; g.cam.yaw = 0;
    this.barriers = this.cfg.areas.map((a) => this.makeBarrier(a.barrierZ));
    const aM = yield* this.asset('villager_m'), aF = yield* this.asset('villager_f'), aA = yield* this.asset(this.allyId);
    const man = this.addNpc('villager_m', aM, 1.5, 38, 0), wom = this.addNpc('villager_f', aF, -1.5, 35, 0);
    this.banner('第二關・東海龍威', 2.2);
    this.cam = { focus: V(0, 47), yaw: Math.PI + 0.25, dist: 14, pitch: 0.28, look: 2 };
    man.walkTo(6, 58, 5.4, 'Running', (n) => n.dispose()); wom.walkTo(-6, 58, 5.0, 'Running', (n) => n.dispose());
    yield sleep(1.2);
    yield this.say('村女', '海裡的妖怪又上岸了！快、快關城門啊——！', 'r');
    // 2. 夥伴從城牆躍下
    const ally = this.addAlly(this.allyId, aA, 0, 49, A); ally.yaw = 0; ally.fs.state = 'idle';
    g.fx.shock(ally.pos, 3.5, 0xffc070); g.fx.sound('dodge'); g.shake(0.3);
    this.cam = { focus: V(0, 51.5), yaw: Math.PI / 2 + 0.35, dist: 7, pitch: 0.22, look: 1.3 };
    yield sleep(0.6);
    if (!this.isNezha) {
      yield this.say('哪吒', '喂！你就是打敗九尾狐的那個人？', 'r');
      yield this.say(P, '你是……？', 'l');
      yield this.say('哪吒', '我是陳塘關總兵李靖的三兒子——哪吒！', 'r');
      yield this.say('哪吒', '東海龍宮那群蝦兵蟹將天天上岸抓人，我爹還不准我出手。哼，我才不管！', 'r');
      yield this.say('哪吒', '你來得正好，跟我一起把牠們打回海裡去！', 'r');
      yield this.say(P, '好，帶路吧。', 'l');
    } else {
      yield this.say('楊戩', '哪吒，東海的妖氣比九尾狐那時還要重。', 'r');
      yield this.say(P, '一定是敖丙那傢伙搞的鬼！上次被我打跑，現在又派兵上岸！', 'l');
      yield this.say('楊戩', '別衝動。這一趟，我陪你去。', 'r');
      yield this.say(P, '哈！有二郎真君幫忙，這次看他往哪裡逃！', 'l');
    }
    this.banner(`${A} 加入同行`, 1.8); g.fx.sound('ready');
    ally.active = true; this.setCutscene(false); this.freeze = false; g.cam.yaw = 0;
    // 3. 三個區域
    for (let i = 0; i < this.cfg.areas.length; i++) yield* this.runArea(i);
    this.phase = 'travel'; h.spawn.set(C.checkpoint[0], 0, C.checkpoint[1]);
    this.setObjective('前往海上祭台'); this.showBeacon(true);
    yield () => h.alive && h.pos.z < C.trigger;
    // 4. 海上祭台：敖丙破浪而出
    this.showBeacon(false); this.setObjective(''); this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    const BP = V(C.pos[0], C.pos[1]); this.clearNear(BP.x, BP.z, 40);
    ally.pos.set(2.6, 0, C.trigger - 2); ally.fs.state = 'idle';
    this.stepCmd = { to: V(-1, C.trigger - 4) };
    this.cam = { focus: V(0, BP.z + 6), yaw: 0.45, dist: 18, pitch: 0.24, look: 3 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI;
    g.fx.pillar(BP, 0x7ad8ff); g.fx.shock(BP, 9, 0x9fe0ff); g.shake(0.6); g.fx.sound('transform');
    yield sleep(0.4);
    const bossAsset = yield* this.asset(FS_BOSS_MODEL, true); // 神化敖丙 GLB
    const boss = this.spawnBoss(C.kind, this.bossName, BP.x, BP.z, bossAsset);
    this.banner('BOSS　' + this.bossName, 2.4);
    this.cam = { focus: BP, yaw: 0.25, dist: 11, pitch: 0.12, look: 3.2 };
    yield sleep(1.2);
    if (this.isAobing) { yield this.say(this.B, '敖丙……龍族的三太子，竟然站在凡人那邊？', 'r'); yield this.say(P, '……你是我？', 'l'); yield this.say(this.B, '我是你心裡被龍族千年怨恨餵大的戾氣——是我讓蝦兵蟹將上岸的！', 'r'); }
    else yield this.say('敖丙', '哪吒！傷了我的巡海夜叉，還敢帶外人闖到龍宮門口？', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    yield this.say('哪吒', '是你們先上岸害人的！今天就跟你算總帳！', this.isNezha ? 'l' : 'r');
    this.cam = { focus: BP, yaw: 0.15, dist: 10, pitch: 0.1, look: 3.2 };
    yield this.say(this.B, '區區凡間小兒……今日就讓你們見識東海龍族的力量！', 'r');
    yield* this.fightBoss(boss, C.checkpoint);
    // 5. 結算
    this.setCutscene(true); this.freeze = true; this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6.5, pitch: 0.24, look: 1.3 };
    if (this.isAobing) yield this.say(P, '……龍族的怨恨，到我這一代為止。', 'l'); else yield this.say('敖丙', '這筆帳……我父王東海龍王，絕不會善罷甘休……', 'r');
    yield this.say('哪吒', '儘管叫他來！我哪吒一個也不怕！', this.isNezha ? 'l' : 'r');
    if (!this.isNezha) {
      yield this.say('哪吒', '欸，跟你一起打架還挺痛快的。從今天起，我就跟著你一起降妖除魔吧！', 'r');
      this.banner('哪吒 正式加入！', 2.2); yield sleep(1.6);
    } else yield this.say('楊戩', '龍王若真動怒，陳塘關恐怕不得安寧……先回去稟告李總兵吧。', 'r');
    this.finish();
  }
}
