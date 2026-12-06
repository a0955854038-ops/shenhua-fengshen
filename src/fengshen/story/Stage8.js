// 第二部劇情（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2Story, V, sleep } from './Part2Base.js';
import { Demon } from '../entities/Demon.js';
import { FS_STAGE8 } from '../config.js';
void THREE; void Demon;
// ===== 第八關 九曲黃河陣・三霄娘娘 =====
export class Stage8 extends Part2Story {
  constructor(game) { super(game, FS_STAGE8, 'stage8', '第八關・九曲黃河陣', '8'); this.travelText = '進入九曲黃河陣'; }
  *script() {
    const g = this.g, P = this.P, C = this.cfg.boss;
    yield* this.opening(30);
    yield this.say(this.N(1), '黃河的水……是金色的。這裡全被三霄的陣法籠罩了。', 'r');
    yield this.say(this.N(0), '雲霄、瓊霄、碧霄三姊妹，法寶是混元金斗和金蛟剪——連神仙被收進去都會失去道行。', 'r');
    yield this.say(P, '三個一起來的話，就先集中打倒一個。', 'l');
    this.go();
    yield* this.areas([null, [this.N(2), '起沙暴了！撐住，等風停！', 2.6], [this.N(1), '熄滅那些燈台，九曲陣就會亂掉！', 2.8]]);
    const BP = yield* this.bossStage(18);
    const spots = [[-7, 2], [7, 2], [0, -4]];
    const bosses = C.kind.map((k, i) => { const p = V(BP.x + spots[i][0], BP.z + spots[i][1]); g.fx.pillar(p, [0x7ab8ff, 0xffd34a, 0x6aff9a][i]); return this.spawnBoss(k, null, p.x, p.z); });
    this.bosses = bosses; this.banner('BOSS　三霄娘娘', 2.4); g.fx.sound('transform');
    this.bossCam(BP, 14, 2.4); yield sleep(1.0);
    yield this.say('雲霄娘娘', '我們的兄長趙公明，被你們用釘頭七箭書害死……今日，以血還血。', 'r');
    yield this.say('瓊霄娘娘', '金蛟剪一出，管你是神仙還是妖怪，一剪兩段！', 'r');
    yield this.say('碧霄娘娘', '姊姊們，別跟他們廢話了——九曲黃河，起！', 'r');
    this.heroCam();
    yield this.say(P, '三位娘娘……得罪了！', 'l');
    yield* this.fightBosses(bosses, C.checkpoint, '三霄娘娘');
    yield* this.ending([
      ['雲霄娘娘', '……妹妹們……是姊姊沒能護住你們……', 'r'],
      [this.N(0), '三霄的魂魄……飛往封神台的方向去了。', 'r'],
      [this.N(1), '通天教主再也坐不住了——他在界牌關擺下了誅仙陣。', 'r'],
      [P, '誅仙陣，四把誅仙劍……走吧。', 'l'],
    ], '下一站：誅仙陣');
  }
  onBossDown(dead, alive) {
    const L = { yunxiao: '雲霄娘娘', qiongxiao: '瓊霄娘娘', bixiao: '碧霄娘娘' };
    if (alive.length) this.bark(alive[0].name, `${L[dead.kind] || dead.name}！——不可原諒！`, 2.6);
  }
}
