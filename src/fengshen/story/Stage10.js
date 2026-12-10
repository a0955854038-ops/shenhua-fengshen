// 第二部劇情（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2Story, V, sleep } from './Part2Base.js';
import { Demon } from '../entities/Demon.js';
import { FS_STAGE10 } from '../config.js';
void THREE; void Demon;
// ===== 第十關 封神台・通天教主（第二部最終章）=====
export class Stage10 extends Part2Story {
  constructor(game) { super(game, FS_STAGE10, 'stage10', '第十關・封神台', '10', 4); this.travelText = '登上封神台'; }
  *script() {
    const g = this.g, P = this.P, C = this.cfg.boss;
    yield* this.opening(36);
    yield this.say(this.N(0), '這裡就是天界……南天門被截教佔領了。', 'r');
    yield this.say(this.N(1), '封神台就在雲海的另一端。通天教主要在那裡，把所有人的魂魄都封上榜。', 'r');
    yield this.say(this.N(2), '從陳塘關、燕山、軒轅墳、朝歌……一路打到這裡了啊。', 'r');
    yield this.say(P, '最後一戰。大家——一起上！', 'l');
    this.go();
    yield* this.areas([null, [this.N(0), '萬仙陣的殘部從雲海湧來了！守住天橋一分四十五秒！', 3], null]);
    const BP = yield* this.bossStage(18);
    this.bossCam(BP, 16, 4);
    for (let k = 0; k < 3; k++) { g.fx.pfx.play('holyPillar', { x: BP.x + (k - 1) * 6, y: 0, z: BP.z - 4 }, { size: 1.4 }); g.shake(0.3); yield sleep(0.35); }
    g.fx.pillar(BP, 0xc8a0ff); g.fx.shock(BP, 11, 0xc8a0ff); g.fx.sound('transform');
    const boss = this.spawnBoss(C.kind, '通天教主', BP.x, BP.z); this.banner('FINAL BOSS　通天教主', 2.6);
    this.bossCam(BP, 13, 3.6); yield sleep(1.2);
    yield this.say('通天教主', '闡教欺我截教門人、毀我十絕陣、破我誅仙陣……今日，便由本座親手了結這場殺劫。', 'r');
    this.heroCam();
    if (this.isDaji) yield this.say(P, '我曾被妖魂佔據、被人當成棋子……但這一次，我的命運由我自己決定！', 'l');
    else yield this.say(P, '殺劫是你們挑起的。百姓何辜？今天就在這裡結束！', 'l');
    yield this.say('通天教主', '螻蟻也敢妄言天命——那就讓你們見識，聖人之力！', 'r');
    yield* this.fightBoss(boss, C.checkpoint);
    yield* this.ending([
      ['通天教主', '……原來如此。殺劫的盡頭，不是誰勝誰負……而是人心。', 'r'],
      [this.N(1), '封神台……在發光。', 'r'],
      ['？？？（天上傳來的聲音）', '三百六十五位正神，各歸其位。封神大劫——至此終結。', 'r'],
      [this.N(0), '……結束了。', 'r'],
      [this.N(2), '嘿，下次打架記得再找我！', 'r'],
      [P, '嗯。回去吧——回到大家身邊。', 'l'],
    ], '神話封神・第二部　完');
  }
  minibossIntro = function* (mb) {
    this.setCutscene(true); this.freeze = true; this.bossCam(mb.pos, 9, 2.4); this.g.fx.pillar(mb.pos, 0xffe08a); this.banner('金靈聖母', 2);
    yield sleep(0.6);
    yield this.say('金靈聖母', '師尊正在封神台上等候。想見他？先過我四象塔這一關！', 'r');
    this.heroCam(); yield this.say(this.P, '那就打過去！', 'l');
  };
  onBossPhase(b) {
    if (b === this.miniboss) return;
    if (b === this.boss && b.phase === 2) this.bark('通天教主', '萬仙來朝——！', 2.4);
    if (b === this.boss && b.phase === 3) { this.bark('通天教主', '誅仙四劍，天地同滅！！', 3); this.g.banner('最終階段・天地同滅', 2); }
  }
}
