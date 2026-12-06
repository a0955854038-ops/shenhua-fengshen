// 第二部劇情（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2Story, V, sleep } from './Part2Base.js';
import { Demon } from '../entities/Demon.js';
import { FS_STAGE6 } from '../config.js';
void THREE; void Demon;
// ===== 第六關 金雞嶺・孔宣 =====
export class Stage6 extends Part2Story {
  constructor(game) { super(game, FS_STAGE6, 'stage6', '第六關・金雞嶺', '6'); this.travelText = '登上金雞嶺頂'; }
  *script() {
    const g = this.g, P = this.P, C = this.cfg.boss;
    yield* this.opening(30);
    yield this.say(this.N(0), '那個聲音說「封神大劫才剛開始」……果然，紂王的大軍又集結了。', 'r');
    yield this.say(this.N(1), '前面就是金雞嶺。聽說鎮守這裡的是孔宣——他背後的五色神光，什麼法寶都能收走。', 'r');
    yield this.say(P, '只要繞到他背後，神光就護不住。大家記住了。', 'l');
    yield this.say(this.N(2), '營寨的商軍發現我們了！', 'r');
    this.go();
    yield* this.areas([null, [this.N(1), '燒掉糧草車！帳篷裡會一直有兵衝出來，動作快！', 3], [this.N(0), '關上在放火箭，小心腳下的預警圈！', 2.8]]);
    const BP = yield* this.bossStage();
    g.fx.pfx.play('sunburst', BP, { size: 2 }); g.fx.sound('transform'); g.shake(0.4);
    const boss = this.spawnBoss(C.kind, '孔宣・五色神光', BP.x, BP.z); this.banner('BOSS　孔宣', 2.4);
    this.bossCam(BP, 11, 2.6); yield sleep(1.0);
    yield this.say('孔宣', '燒我糧草、破我關隘……好膽量。可惜，在五色神光面前，一切法寶、一切兵刃，都是虛妄。', 'r');
    this.heroCam();
    yield this.say(P, '那就試試看——你的神光，護得住背後嗎？', 'l');
    yield this.say('孔宣', '狂妄！', 'r');
    this.bark(this.N(0), '他的羽扇一亮就是神光護體——繞到他身後打！', 3.2);
    yield* this.fightBoss(boss, C.checkpoint);
    yield* this.ending([
      ['孔宣', '……五色神光，竟被凡人看破了破綻。罷了，我本是西方孔雀，這場殺劫，與我無關了。', 'r'],
      [this.N(1), '他化作一隻孔雀飛走了……', 'r'],
      [P, '前面還有聞太師的十絕陣。走吧。', 'l'],
    ], '下一站：十絕陣');
  }
  onBossPhase(b) { if (b === this.boss && b.phase === 2) this.bark('孔宣', '五色神光・全開——！', 2.4); }
}
