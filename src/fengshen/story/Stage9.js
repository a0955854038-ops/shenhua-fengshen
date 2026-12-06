// 第二部劇情（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2Story, V, sleep } from './Part2Base.js';
import { Demon } from '../entities/Demon.js';
import { FS_STAGE9 } from '../config.js';
void THREE; void Demon;
// ===== 第九關 誅仙陣 =====
export class Stage9 extends Part2Story {
  constructor(game) { super(game, FS_STAGE9, 'stage9', '第九關・誅仙陣', '9'); this.travelText = '進入誅仙陣心'; }
  *script() {
    const g = this.g, P = this.P, C = this.cfg.boss;
    yield* this.opening(30);
    yield this.say(this.N(0), '「非四聖不能破」——這就是誅仙陣。四座門，誅仙、戮仙、陷仙、絕仙。', 'r');
    yield this.say(this.N(2), '天上在下劍！', 'r');
    yield this.say(P, '一門一門闖過去。陣心的四把劍，就是最後的關卡。', 'l');
    this.go();
    yield* this.areas([null, [this.N(1), '戮仙門前有人——是截教的多寶道人！', 2.6], [this.N(0), '陷仙門的陣眼在驅動劍雨，打碎它們！', 2.8]]);
    const BP = yield* this.bossStage(18);
    const spots = C.spots || [[-12, -140], [12, -140], [-12, -164], [12, -164]];
    for (let k = 0; k < 4; k++) { g.fx.pfx.play('smite', { x: spots[k][0], y: 0, z: spots[k][1] }, { size: 1.4 }); g.shake(0.3); yield sleep(0.25); }
    const bosses = C.kind.map((k, i) => this.spawnBoss(k, null, spots[i][0], spots[i][1]));
    this.bosses = bosses; this.banner('BOSS　誅仙四劍', 2.4); g.fx.sound('transform');
    this.bossCam(BP, 20, 3); yield sleep(1.0);
    yield this.say('（陣中迴盪的聲音）', '誅仙利，戮仙亡，陷仙四處起紅光，絕仙變化無窮妙——', 'r');
    this.heroCam();
    yield this.say(this.N(1), '四把劍各守一門，不會離開自己的位置。', 'r');
    yield this.say(P, '那就各個擊破！', 'l');
    yield* this.fightBosses(bosses, C.checkpoint, '誅仙四劍');
    yield* this.ending([
      [this.N(2), '四把劍……都插回地上不動了。', 'r'],
      [this.N(0), '誅仙陣破了。可是剛剛那陣怒吼——是通天教主。', 'r'],
      ['？？？（雲端傳來的聲音）', '好……好得很。封神台上，本座親自送你們上榜。', 'r'],
      [P, '封神台……最後的決戰了。', 'l'],
    ], '下一站：封神台');
  }
  onBossDown(dead, alive) { if (alive.length) this.bark(this.N(0), `${dead.name}斷了！還剩 ${alive.length} 把！`, 2.2); }
  minibossIntro = function* (mb) {
    this.setCutscene(true); this.freeze = true; this.bossCam(mb.pos, 9, 2.2); this.g.fx.pillar(mb.pos, 0x7affc8); this.banner('多寶道人', 2);
    yield sleep(0.6);
    yield this.say('多寶道人', '師尊的誅仙陣，豈容你們放肆！多寶塔——收！', 'r');
    this.heroCam(); yield this.say(this.P, '讓開！', 'l');
  };
}
