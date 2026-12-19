// 第一關「妖亂村口」：村民被妖獸追殺 → 求救 → 主角挺身而出 → 擊退追兵 → 村落／神殿廣場／後山道三區 → 天壇 Boss 神化妲己
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
import { Boss } from '../entities/Boss.js';
import { SPAWN, ALTAR } from '../world/AncientVillage.js';
import { FS_STAGE1 } from '../config.js';

const $ = (id) => document.getElementById(id);
export const CHECKPOINT_BOSS = new THREE.Vector3(0, 0, -114);
const BOSS_POS = new THREE.Vector3(0, 0, -129);

export class Stage1 extends StoryBase {
  constructor(game) {
    super(game, FS_STAGE1, 'stage1'); this.beaconPos = { x: ALTAR.x, z: ALTAR.z + 12 };
    this.bossName = this.isDaji ? '妲己・心魔（九尾天狐）' : '神化妲己・九尾天狐';
  }
  // ---- 主腳本 ----
  *script() {
    const g = this.g, h = g.hero, P = this.P;
    // 1. 村口：村民被山魈追殺
    this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN); h.yaw = Math.PI; g.cam.yaw = 0;
    const [aM, aF] = [yield* this.asset('villager_m'), yield* this.asset('villager_f')];
    const man = this.addNpc('villager_m', aM, 1.6, 20, Math.PI), wom = this.addNpc('villager_f', aF, -1.2, 18, Math.PI);
    const chasers = g.enemies.filter((e) => e.type === 'imp' && e.home.z > 20).slice(0, 3);
    chasers.forEach((e, i) => { e.pos.set(-2.5 + i * 2.5, 0, 8 - (i % 2) * 2); e.yaw = 0; e.setState('patrol'); this.scripted.add(e); });
    this.chasers = chasers; this.chaseOn = true;
    this.barriers = FS_STAGE1.areas.map((A) => this.makeBarrier(A.barrierZ));
    this.cam = { focus: new THREE.Vector3(0, 0, 30), yaw: 0, dist: 11, pitch: 0.24 };
    this.banner('第一關・妖亂村口', 2);
    man.walkTo(2.6, 41.5, 5.6, 'Running', (n) => { n.faceTo = wom.pos; n.pose('Walking', 0.02); });
    wom.walkTo(-1.2, 36, 5.2, 'Running', (n) => { n.play('Shot_in_the_Back_and_Fall', { loop: false, ts: 1.7 }); this.womanDown = true; });
    yield sleep(1.2);
    yield this.say('村女', '救命啊——！妖怪……妖怪追來了！', 'r');
    yield (dt) => this.womanDown;
    this.chaseOn = false; // 追兵停在村女身後，伺機而動
    yield sleep(0.8);
    wom.play('SideLying_Reach_Help', { fade: 0.6 });
    this.cam = { focus: new THREE.Vector3(0.5, 0, 39), yaw: Math.PI + 1.15, dist: 9, pitch: 0.3 };
    yield this.say('村男', `這位${this.honor}！求求您救救我們！山魈從神殿那頭衝下來，見人就抓……`, 'r');
    yield this.say('村女', '我……我的腳扭到了，跑不動了……救救我……', 'r');
    // 2. 挺身而出
    this.cam = { focus: h.pos, yaw: Math.PI + 0.8, dist: 7, pitch: 0.25, look: 1.3 };
    this.stepCmd = { to: new THREE.Vector3(0.3, 0, 34.2) };
    yield this.say(P, '別怕，躲到我身後。', 'l');
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 5;
    this.stepCmd = null; h.yaw = Math.PI;
    this.cam = { focus: h.pos, yaw: Math.PI - 0.9, dist: 5, pitch: 0.2, look: 1.35 };
    yield this.say(P, this.isDaji ? '敢在我眼前欺負凡人？小妖們，你們找錯對象了。' : `區區妖孽，也敢在人間作亂！這裡，由我${P}來守！`, 'l');
    this.cam = { focus: new THREE.Vector3(0, 0, 33), yaw: 1.25, dist: 12, pitch: 0.3 };
    this.banner('挺身而出！', 1.6); yield sleep(1.2); g.fx.sound('ready');
    this.setCutscene(false); this.freeze = false; this.phase = 'defend'; g.cam.yaw = 0;
    for (const e of chasers) { this.scripted.delete(e); e.home.copy(e.pos); e.T = { ...e.T, aggro: 30, leash: 40 }; e.setState('chase'); e.cd = 0.8; }
    this.defendKills = 0; this.setObjective('擊退追殺村民的妖獸 0 / 3');
    yield (dt) => this.defendKills >= 3;
    // 3. 道謝、指引天壇
    yield sleep(0.8); this.setObjective('');
    this.setCutscene(true); this.freeze = true;
    wom.play('Walking_Woman', { fade: 0.8 }); wom.faceTo = null;
    const near = (x, z) => [h.pos.x + x, h.pos.z + z];
    let arrived = 0; const [mx, mz] = near(1.8, 2.6), [fx, fz] = near(-1.4, 2.8);
    man.walkTo(mx, mz, 1.4, 'Walking', (n) => { arrived++; n.faceTo = h.pos; n.pose('Walking', 0.02); });
    wom.walkTo(fx, fz, 1.2, 'Walking_Woman', (n) => { arrived++; n.faceTo = h.pos; n.pose('Walking_Woman', 0.02); });
    h.yaw = 0; this.cam = { focus: new THREE.Vector3(h.pos.x, 0, h.pos.z + 1.4), yaw: Math.PI * 0.5 + 0.3, dist: 7, pitch: 0.25 };
    yield (dt) => arrived >= 2 || (this._ar = (this._ar || 0) + dt) > 5;
    yield this.say('村男', `多謝${this.honor}救命之恩！`, 'r');
    yield this.say('村女', this.isDaji ? '那些妖怪……都是從後山天壇冒出來的。天壇上有個跟仙子您長得一模一樣的女子，她一笑，妖獸就從地底爬出來！' : '那些妖怪……都是從後山天壇冒出來的。聽說天壇上有個美得嚇人的女子，她一笑，妖獸就從地底爬出來……', 'r');
    yield this.say(P, this.isDaji ? '跟我一模一樣？……有意思。你們先回村裡躲好，我去天壇看看。' : '妖媚之氣……莫非是她。你們先回村裡躲好，我去天壇看看。', 'l');
    man.faceTo = wom.faceTo = null;
    man.walkTo(-9, 47, 2.2, 'Walking', (n) => n.dispose()); wom.walkTo(-10, 46, 2.0, 'Walking_Woman', (n) => n.dispose());
    this.setCutscene(false); this.freeze = false; g.cam.yaw = 0;
    this.tutTfReady = true; // 救完村民、恢復操作：跳出神化教學（main.js updateTutorial）
    for (let i = 0; i < FS_STAGE1.areas.length; i++) yield* this.runArea(i);
    this.phase = 'travel'; h.spawn.copy(CHECKPOINT_BOSS);
    this.setObjective('前往後山天壇'); this.showBeacon(true);
    yield (dt) => h.alive && h.pos.z < -116 && Math.abs(h.pos.x) < 16;
    // 4. 天壇：妲己現身 → 神化 → Boss 戰
    this.showBeacon(false); this.setObjective('');
    this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    for (const e of g.enemies) if (e.alive && Math.hypot(e.pos.x - ALTAR.x, e.pos.z - ALTAR.z) < 42) { e.alive = false; e.v.g.visible = false; e.v.ring.material.opacity = 0; } // 妲己現身：山道上的小妖散去
    const aD = yield* this.asset('daji_h');
    const daji = this.addNpc('daji_h', aD, BOSS_POS.x, BOSS_POS.z, 0); daji.view && (daji.view.walkPhase = 0);
    this.dajiNpc = daji;
    this.stepCmd = { to: new THREE.Vector3(0, 0, -119) };
    this.cam = { focus: new THREE.Vector3(0, 0, -124), yaw: 0.55, dist: 13, pitch: 0.3 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st2 = (this._st2 || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI;
    this.cam = { focus: BOSS_POS, yaw: 0.3, dist: 5.5, pitch: 0.18, look: 1.3 };
    this.npcTalk = daji;
    if (this.isDaji) {
      yield this.say('？？？', '呵呵……終於來了，另一個「我」。', 'r');
      this.cam = { focus: h.pos, yaw: Math.PI - 0.4, dist: 5, pitch: 0.2, look: 1.3 };
      yield this.say(P, '冒用我的模樣驅使妖獸……你到底是什麼東西？', 'l');
      this.cam = { focus: BOSS_POS, yaw: 0.2, dist: 6, pitch: 0.2, look: 1.4 };
      yield this.say('妲己・心魔', '我是你捨棄的妖性啊——讓你看看，九尾天狐真正的力量！', 'r');
    } else {
      yield this.say('妲己', '呵呵……又來了一個不知死活的神仙。', 'r');
      this.cam = { focus: h.pos, yaw: Math.PI - 0.4, dist: 5, pitch: 0.2, look: 1.3 };
      yield this.say(P, `妲己！以妖術驅使妖獸、禍亂人間，今日我${P}便收了你！`, 'l');
      this.cam = { focus: BOSS_POS, yaw: 0.2, dist: 6, pitch: 0.2, look: 1.4 };
      yield this.say('妲己', '就憑你？那就讓你見識見識——九尾天狐的真正模樣！', 'r');
    }
    this.npcTalk = null;
    // 神化演出
    this.cam = { focus: BOSS_POS, yaw: 0.3, dist: 14, pitch: 0.3, look: 2.2 };
    g.fx.pillar(BOSS_POS, 0xff7ab0); g.fx.sound('transform'); g.shake(0.5);
    yield sleep(0.5); g.fx.shock(BOSS_POS, 8, 0xff7ab0); daji.dispose(); this.dajiNpc = null;
    const boss = this.boss = new Boss(g.scene, BOSS_POS.x, BOSS_POS.z, yield* this.asset('daji_d', true), { name: this.bossName });
    boss.yaw = 0; boss.setState('intro'); g.enemies.push(boss);
    this.banner('BOSS　' + this.bossName, 2.4); g.fx.pillar(BOSS_POS, 0xffd0e0);
    yield sleep(2.0);
    this.setCutscene(false); this.freeze = false; this.phase = 'boss'; g.cam.yaw = 0;
    h.spawn.copy(CHECKPOINT_BOSS); boss.setState('chase'); boss.cd = 1.2;
    this.setObjective('擊敗 ' + this.bossName); $('boss').style.display = 'block'; $('bossName').textContent = this.bossName;
    yield (dt) => !boss.alive;
    // 5. 結算
    this.phase = 'outro'; this.setObjective(''); yield sleep(2.4); $('boss').style.display = 'none';
    this.setCutscene(true); this.freeze = true; this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.25, look: 1.3 };
    if (this.isDaji) { yield this.say('妲己・心魔', '你……終究還是……選擇了凡人……', 'r'); yield this.say(P, '我的力量，由我自己決定怎麼用。', 'l'); }
    else { yield this.say('妲己', '不可能……我竟敗給一個……', 'r'); yield this.say(P, '妖氣散了。……但這股力量的源頭，似乎還在更深的地方。', 'l'); }
    this.finish();
  }
}
