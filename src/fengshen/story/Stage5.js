// 第五關「朝歌摘星樓」（第一部最終章）：烽火中的朝歌 → 逃難百姓示警 → 朝歌大街 → 午門廣場（守門 90 秒）→ 九間殿前（中頭目 玉石琵琶精）
// → 摘星樓高台：妲己現身、化為九尾妖狐真身（三階段）→ 朝歌破曉、尾聲（女媧的聲音：封神大劫才剛開始）
// 同行：全部已加入的夥伴（主角以外的楊戩、哪吒、雷震子）。主角是妲己時，最終 Boss 是奪走她身體的妖魂。
import * as THREE from 'three';
import { StoryBase, sleep } from './StoryBase.js';
import { SPAWN5 } from '../world/Zhaoge.js';
import { FS_STAGE5 } from '../config.js';

export class Stage5 extends StoryBase {
  constructor(game) {
    super(game, FS_STAGE5, 'stage5');
    const B = FS_STAGE5.boss; this.beaconPos = { x: B.pos[0], z: B.pos[1] + 14 };
    this.team = this.party(['yangjian', 'nezha', 'aobing', 'leizhenzi'], 3);
    this.bossName = this.isDaji ? '九尾妖狐・妲己妖魂' : '九尾妖狐・妲己真身'; this.bgmSuffix = '5';
  }
  *script() {
    const g = this.g, h = g.hero, P = this.P, C = this.cfg.boss, V = (x, z) => new THREE.Vector3(x, 0, z), W = g.world;
    const names = this.team.map((t) => t[1]), A1 = names[0], A2 = names[1] || names[0], A3 = names[2] || A1;
    // 1. 烽火朝歌
    this.setCutscene(true); this.freeze = true; this.setObjective('');
    h.pos.copy(SPAWN5); h.yaw = Math.PI; g.cam.yaw = 0;
    this.barriers = this.cfg.areas.map((a) => this.makeBarrier(a.barrierZ));
    const assets = []; for (const [id] of this.team) assets.push(yield* this.asset(id));
    const aF = yield* this.asset('villager_f'), aM = yield* this.asset('villager_m'); this.aDaji = yield* this.asset('daji_h');
    const allies = this.team.map(([id, name], i) => { const a = this.addAlly(id, assets[i], [-2.2, 2.2, 0][i], [58, 58, 60][i], name); a.yaw = Math.PI; return a; });
    this.banner('第五關・朝歌摘星樓', 2.4);
    this.cam = { focus: V(0, -40), yaw: 0.12, dist: 75, pitch: 0.42, look: 14 };
    yield sleep(1.8);
    this.cam = { focus: V(0, 30), yaw: 0.25, dist: 22, pitch: 0.28, look: 3 };
    yield sleep(0.8);
    const wom = this.addNpc('villager_f', aF, -2, 40, 0), man = this.addNpc('villager_m', aM, 2, 42, 0);
    wom.walkTo(-1.5, 52, 5, 'Running', (n) => { n.faceTo = h.pos; n.pose('Running', 0.1); }); man.walkTo(1.5, 53, 5, 'Running', (n) => { n.faceTo = h.pos; n.pose('Running', 0.1); });
    yield sleep(1.6);
    this.cam = { focus: V(0, 54), yaw: Math.PI - 0.4, dist: 7.5, pitch: 0.2, look: 1.3 };
    yield this.say('逃難的村女', '別往裡走了！大王被妖妃迷了心竅，下令火燒朝歌……禁軍見人就殺！', 'r');
    yield this.say('逃難的村男', '宮裡還養著一群狐狸精，晚上就跑出來吃人……摘星樓上夜夜都是笑聲啊！', 'r');
    yield this.say(P, '你們快出城。這一切，今晚就會結束。', 'l');
    wom.walkTo(-8, 66, 5, 'Running', (n) => n.dispose()); man.walkTo(8, 66, 5, 'Running', (n) => n.dispose());
    this.cam = { focus: h.pos, yaw: Math.PI - 0.6, dist: 7, pitch: 0.2, look: 1.4 };
    yield this.say(A1, '看那座塔——摘星樓。妖氣衝天，妲己一定在那裡。', 'r');
    if (this.team.length > 2) yield this.say(A3, '一路走來終於到這裡了。大家，一起上！', 'r');
    yield this.say(A2, '禁軍來了！先殺出一條路！', 'r');
    for (const a of allies) a.active = true;
    this.banner(names.join('、') + ' 同行', 1.8);
    this.setCutscene(false); this.freeze = false; g.cam.yaw = 0;
    // 2. 朝歌大街
    yield* this.runArea(0);
    // 3. 午門廣場：守門戰
    this.bark(A2, '午門要開了——裡面的妖軍會全部衝出來！撐住一分半，等城門機關鬆開！', 3.4);
    yield* this.runArea(1);
    this.bark(A1, '城門破了！衝進九間殿！', 2.4);
    // 4. 九間殿前：中頭目（runArea 內呼叫 minibossIntro/Outro）
    yield* this.runArea(2);
    this.phase = 'travel'; h.spawn.set(C.checkpoint[0], 0, C.checkpoint[1]);
    this.setObjective('登上摘星樓'); this.showBeacon(true);
    yield () => h.alive && h.pos.z < C.trigger;
    // 5. 摘星樓高台：妲己
    this.showBeacon(false); this.setObjective(''); this.setCutscene(true); this.freeze = true; this.phase = 'bossIntro';
    const BP = V(C.pos[0], C.pos[1]); this.clearNear(BP.x, BP.z, 40);
    allies.forEach((a, i) => { a.pos.set([-3, 3, 0][i], 0, C.trigger - [4, 4, 2][i]); a.fs.state = 'idle'; a.yaw = Math.PI; });
    this.stepCmd = { to: V(0, C.trigger - 8) };
    const dj = this.addNpc('daji_h', this.aDaji, BP.x, BP.z + 2, 0); dj.faceTo = h.pos;
    this.cam = { focus: V(0, BP.z + 4), yaw: 0.35, dist: 15, pitch: 0.2, look: 2.2 };
    yield (dt) => !this.stepCmd || h.pos.distanceTo(this.stepCmd.to) < 0.6 || (this._st = (this._st || 0) + dt) > 3;
    this.stepCmd = null; h.yaw = Math.PI;
    this.cam = { focus: V(BP.x, BP.z + 2), yaw: 0.3, dist: 5, pitch: 0.12, look: 1.5 }; this.npcTalk = dj;
    yield this.say('妲己', '呵呵呵……雉雞妹妹、琵琶妹妹都不在了呢。一路追到朝歌，辛苦你們了。', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    if (this.isDaji) {
      yield this.say(P, '妖狐，你用我的樣子迷惑紂王、焚城殺人——今天我要把這身子拿回來！', 'l');
      this.cam = { focus: V(BP.x, BP.z + 2), yaw: 0.3, dist: 5, pitch: 0.12, look: 1.5 };
      yield this.say('妲己', '你的身子？沒有我，你不過是個軟弱的凡人小姑娘罷了。', 'r');
    } else {
      yield this.say(P, '妲己！你迷惑紂王、殘害百姓、驅使妖獸作亂——今天就是你的末日！', 'l');
      this.cam = { focus: V(BP.x, BP.z + 2), yaw: 0.3, dist: 5, pitch: 0.12, look: 1.5 };
      yield this.say('妲己', '末日？這天下早就是我的了。紂王是我的傀儡，大商是我的玩物。', 'r');
    }
    yield this.say('妲己', '就讓你們看看——什麼才是真正的九尾天狐！', 'r');
    this.npcTalk = null;
    // 化為九尾妖狐
    this.cam = { focus: BP, yaw: 0.25, dist: 16, pitch: 0.16, look: 3.4 };
    g.fx.pillar(BP, 0xff4a8a); g.fx.pfx.play('foxCircle', BP, { size: 2 }); g.fx.sound('transform'); g.shake(0.6);
    yield sleep(0.9);
    dj.dispose(); this.npcs = this.npcs.filter((n) => n !== dj);
    g.fx.shock(BP, 11, 0xff4a8a); g.fx.pfx.play('bigBoom', BP, { size: 2 }); g.shake(0.8);
    const boss = this.spawnBoss(C.kind, this.bossName, BP.x, BP.z); boss.roar(2.2); // 獸神化妲己模型：現身時仰天狐嘯（Howl）
    this.banner('FINAL BOSS　' + this.bossName, 2.6);
    yield sleep(1.4);
    yield this.say(this.bossName, '（震天的狐嘯）跪下吧——在九尾面前，神仙也不過是螻蟻！', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    yield this.say(A1, '別被牠的氣勢嚇到！大家一起上！', 'r');
    yield* this.fightBoss(boss, C.checkpoint);
    // 6. 破曉
    if (W.calm) W.calm();
    this.setCutscene(true); this.freeze = true; this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 7, pitch: 0.24, look: 1.3 };
    yield this.say(this.bossName, '不可能……我、九尾天狐……竟然會……', 'r');
    yield sleep(0.6);
    yield this.say(A2, '火……熄了。天要亮了。', 'r');
    if (this.isDaji) yield this.say(P, '……終於，這副身子又只屬於我一個人了。', 'l');
    else yield this.say(P, '朝歌的百姓，終於可以看見早晨了。', 'l');
    this.cam = { focus: V(0, BP.z - 30), yaw: 0.2, dist: 40, pitch: 0.1, look: 25 };
    g.fx.pillar(V(0, BP.z - 10), 0xfff0c0);
    yield this.say('？？？（天上傳來的聲音）', '……做得好。但封神大劫，此刻才真正開始。', 'r');
    yield this.say(A1, '……那是誰的聲音？', 'r');
    this.banner('神話封神・第一部　完', 3); yield sleep(2.4);
    this.finish();
  }
  // 中頭目：玉石琵琶精
  *minibossIntro(mb) {
    const g = this.g, h = g.hero; this.setCutscene(true); this.freeze = true;
    this.cam = { focus: mb.pos, yaw: 0.3, dist: 9, pitch: 0.12, look: 2.2 };
    g.fx.pillar(mb.pos, 0x9affd8); g.fx.sound('transform'); this.banner('玉石琵琶精', 2);
    yield sleep(0.8);
    yield this.say('玉石琵琶精', '（錚——）姐姐的宴席，可不歡迎不速之客喲～', 'r');
    this.cam = { focus: h.pos, yaw: Math.PI - 0.5, dist: 6, pitch: 0.2, look: 1.4 };
    yield this.say(this.P, '雉雞精死前掉的白玉碎片……原來是你的琴身。', 'l');
    yield this.say('玉石琵琶精', '那就讓你們聽聽——十面埋伏！', 'r');
  }
  *minibossOutro() { this.bark('玉石琵琶精', '姐姐……小心……他們……', 2.6); }
  onBossPhase(b) {
    if (b === this.miniboss && b.phase === 2) this.bark('玉石琵琶精', '弦斷了也要彈完這一曲！', 2.4);
    if (b !== this.boss || b === this.miniboss) return;
    if (b.phase === 2) this.bark(this.bossName, '九尾怒焰——燒盡一切！', 2.6);
    if (b.phase === 3) { this.bark(this.bossName, '九尾天狐・狂————！！', 3); this.g.banner('最終階段・九尾天狐・狂', 2); }
  }
}
