// 第四關「軒轅妖穴」：循著夔身上殘留的妖氣來到軒轅墳 → 守墓老人示警、殭屍破土 → 荒墳林／封印碑林（摧毀三座鎮妖碑）／墓道 → 墳前祭壇 Boss 九頭雉雞精
// 同行：已加入的夥伴（哪吒、雷震子；主角是其中一人時換成楊戩）。擊敗後得知妲己已入主朝歌。
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
import { SPAWN4 } from '../world/XuanyuanTomb.js';
import { FS_STAGE4 } from '../config.js';

export class Stage4 extends StoryBase {
  constructor(game) {
    super(game, FS_STAGE4, 'stage4');
    const B = FS_STAGE4.boss; this.beaconPos = { x: B.pos[0], z: B.pos[1] + 14 };
    this.team = this.party(['nezha', 'aobing', 'leizhenzi', 'yangjian'], 3); this.bossName = '九頭雉雞精'; this.bgmSuffix = '4';
  }
  *script() {
    const g = this.g, h = g.hero, P = this.P, C = this.cfg.boss, V = (x, z) => new THREE.Vector3(x, 0, z), W = g.world;
    const [A1, A2] = this.team.map((t) => t[1]); const S1 = this.isDaji ? 'l' : 'r';
    // 1. 月夜荒墳
    this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN4); h.yaw = Math.PI; g.cam.yaw = 0;
    this.barriers = this.cfg.areas.map((a) => this.makeBarrier(a.barrierZ));
    const assets = []; for (const [id] of this.team) assets.push(yield* this.asset(id)); const aOld = yield* this.asset('villager_m');
    const allies = this.team.map(([id, name], i) => { const a = this.addAlly(id, assets[i], [-2, 2, 0][i], [56.5, 56.5, 58.5][i], name); a.yaw = Math.PI; return a; });
    this.banner('第四關・軒轅妖穴', 2.2);
    this.cam = { focus: V(0, 34), yaw: 0.15, dist: 20, pitch: 0.55, look: 1 };
    yield sleep(1.6);
    this.cam = { focus: V(0, 54), yaw: Math.PI + 0.3, dist: 8, pitch: 0.2, look: 1.4 };
    yield this.say(A1, '好重的屍氣……夔身上那股妖氣，就是從這裡飄出去的。', 'r');
    yield this.say(P, '軒轅墳——傳說中三妖藏身的妖穴。', 'l');
    if (this.team.some((t) => t[0] === 'aobing_h')) yield this.say('敖丙', '這股妖氣……跟當初蠱惑龍宮、讓我們上岸害人的，是同一種。這次換我來贖罪。', 'r');
    yield this.say(A2, '連月亮都是紫的。大家小心，別離太遠。', 'r');
    // 2. 守墓老人
    const old = this.addNpc('villager_m', aOld, 6, 44, Math.PI); old.pose('Running', 0.1); old.faceTo = h.pos;
    this.cam = { focus: V(5, 46), yaw: Math.PI - 0.5, dist: 7, pitch: 0.18, look: 1.2 };
    yield this.say('守墓老人', '你、你們……是活人？快走！這片墳每到夜裡，死人就會爬起來！', 'r');
    yield this.say(P, '老人家別怕。這裡發生了什麼事？', 'l');
    yield this.say('守墓老人', '碑林裡那三座鎮妖碑，本來是鎮住墳裡屍氣的……半年前被一隻九頭怪鳥反轉了符文！', 'r');
    yield this.say('守墓老人', '現在那些碑反過來吸陰氣養屍——碑不碎，殭屍就殺不完啊！', 'r');
    yield this.say(P, '明白了。你先躲好，我們去打碎那些碑。', 'l');
    old.walkTo(14, 58, 4.5, 'Running', (n) => n.dispose());
    // 3. 殭屍破土
    for (const [x, z] of [[-12, 44], [11, 40]]) { g.fx.vfx.dust({ x, y: 0, z: z + 2 }); g.fx.pfx.play('slam', { x, y: 0, z: z + 2 }, { size: 0.8 }); }
    g.shake(0.4); g.fx.sound('orb');
    this.cam = { focus: V(0, 44), yaw: 0.1, dist: 13, pitch: 0.25, look: 1.6 };
    yield sleep(0.8);
    yield this.say(A1, '來了！跳著走的……那就是殭屍！', 'r');
    for (const a of allies) a.active = true;
    this.banner(this.team.map((t) => t[1]).join('、') + ' 同行', 1.8);
    this.setCutscene(false); this.freeze = false; g.cam.yaw = 0;
    // 4. 三個區域
    yield* this.runArea(0);
    yield* this.runArea(1);
    this.bark(A2, '碑一碎，墳裡就安靜多了。前面是墓道！', 2.8);
    yield* this.runArea(2);
    this.phase = 'travel'; h.spawn.set(C.checkpoint[0], 0, C.checkpoint[1]);
    this.setObjective('穿過軒轅墳門'); this.showBeacon(true);
    yield () => h.alive && h.pos.z < C.trigger;
    // 5. 墳前祭壇：九頭雉雞精
    this.showBeacon(false); this.setObjective(''); this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    const BP = V(C.pos[0], C.pos[1]); this.clearNear(BP.x, BP.z, 40);
    allies.forEach((a, i) => { a.pos.set([-3, 3, 0][i], 0, C.trigger - [4, 4, 2][i]); a.fs.state = 'idle'; a.yaw = Math.PI; });
    this.stepCmd = { to: V(0, C.trigger - 7) };
    this.cam = { focus: V(0, BP.z + 6), yaw: 0.4, dist: 18, pitch: 0.24, look: 3 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI;
    yield this.say('？？？', '嘻嘻嘻……嘻嘻嘻嘻……', 'r');
    for (let k = 0; k < 3; k++) { g.fx.pfx.play('flamePillar', { x: BP.x + (k - 1) * 5, y: 0, z: BP.z - 6 }, { size: 1 }); g.shake(0.25); yield sleep(0.3); }
    g.fx.pillar(BP, 0xff7a3a); g.fx.shock(BP, 9, 0xff7a3a); g.fx.sound('transform');
    const bossAsset = yield* this.asset('pheasant_boss', true); // 九頭雉雞精 GLB（載入失敗時退回程序化模型）
    const boss = this.spawnBoss(C.kind, this.bossName, BP.x, BP.z, bossAsset); boss.roar(2.2);
    this.banner('BOSS　' + this.bossName, 2.4);
    this.cam = { focus: BP, yaw: 0.3, dist: 13, pitch: 0.12, look: 3.4 };
    yield sleep(1.0);
    yield this.say('九頭雉雞精', '九個腦袋都聞到了——新鮮的魂魄！妲己姐姐說，誰敢靠近軒轅墳，就拿去餵我！', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    if (this.isDaji) yield this.say(P, '……妲己姐姐？你說的，是佔了我身子的那隻九尾狐吧。', 'l');
    else yield this.say(P, '妲己在哪裡？', 'l');
    yield this.say('九頭雉雞精', '姐姐早就入主朝歌、迷住了紂王，整個大商都是她的了——你們到不了那裡的！', 'r');
    yield this.say(A1, '少廢話！先拔光你的毛！', 'r');
    yield* this.fightBoss(boss, C.checkpoint);
    // 6. 妖霧散去
    if (W.calm) W.calm();
    this.setCutscene(true); this.freeze = true; this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6.5, pitch: 0.24, look: 1.3 };
    yield this.say('九頭雉雞精', '姐、姐姐……會替我們……報仇的……', 'r');
    yield this.say(A2, '牠死前掉下了這個……是一片白玉，像是琵琶的碎片。', 'r');
    yield this.say(P, '三妖的最後一個，玉石琵琶精……還有妲己，都在朝歌。', 'l');
    yield this.say(A1, '那就去朝歌，把這一切了結吧！', S1);
    this.banner('下一站：朝歌', 2); yield sleep(1.4);
    this.finish();
  }
  onBossPhase(b) { if (b === this.boss && b.phase === 2) this.bark('九頭雉雞精', '九首焚天——全部燒成灰！', 2.6); }
}
