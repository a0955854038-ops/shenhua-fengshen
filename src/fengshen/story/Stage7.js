// 第二部劇情（拆成每關一個檔案，進關時才下載）
import * as THREE from 'three';
import { Part2Story, V, sleep } from './Part2Base.js';
import { Demon } from '../entities/Demon.js';
import { FS_STAGE7 } from '../config.js';
void THREE; void Demon;
// ===== 第七關 十絕陣・聞太師 =====
export class Stage7 extends Part2Story {
  constructor(game) { super(game, FS_STAGE7, 'stage7', '第七關・十絕陣', '7'); this.travelText = '進入陣心'; }
  *script() {
    const g = this.g, P = this.P, C = this.cfg.boss;
    yield* this.opening(28);
    yield this.say(this.N(0), '這就是十絕陣……十座陣台，每座都是一種殺陣。', 'r');
    yield this.say(this.N(2), '天上在打雷！這是天絕陣——別站在發光的圈圈裡！', 'r');
    yield this.say(P, '十天君守陣，聞太師坐鎮陣心。一陣一陣破過去！', 'l');
    this.go();
    yield* this.areas([null, [this.N(1), '地烈陣的陣眼——打碎四座陣眼，陣法就散了！', 3], [this.N(2), '紅水陣！地面會湧出紅水，看到預警就閃！', 2.8]]);
    const BP = yield* this.bossStage();
    // 陣心四座陣眼：每座讓聞仲減傷 20%
    this.eyes = (C.eyes || []).map(([x, z]) => { const e = new Demon(g.scene, 'eye', x, z); g.enemies.push(e); const r = 0.9; e.box = { minX: x - r, maxX: x + r, minZ: z - 0.6, maxZ: z + 0.6 }; g.world.boxes.push(e.box); g.fx.pillar({ x, z }, 0xb06aff); return e; });
    for (let k = 0; k < 3; k++) { g.world.strike(BP.x + (k - 1) * 5, BP.z); g.shake(0.3); yield sleep(0.3); }
    const boss = this.spawnBoss(C.kind, '聞太師・聞仲', BP.x, BP.z); this.banner('BOSS　聞太師', 2.4);
    this.bossCam(BP, 12, 3); yield sleep(1.0);
    yield this.say('聞仲', '老夫輔佐三代商王，四十年來南征北戰——豈能看著你們這群叛逆，動搖大商根基！', 'r');
    this.heroCam();
    yield this.say(P, '太師忠心可敬，可紂王早已失盡民心！', 'l');
    yield this.say('聞仲', '住口！天眼之下，邪不勝正——陣眼不破，你們傷不了老夫分毫！', 'r');
    this.bark(this.N(0), '四座陣眼在替他擋傷害！先打碎陣眼！', 3.2);
    yield* this.fightBoss(boss, C.checkpoint);
    yield* this.ending([
      ['聞仲', '……老夫一生忠於大商，到頭來……也許，天命真的變了。', 'r'],
      [this.N(1), '太師……是個值得尊敬的對手。', 'r'],
      [this.N(0), '十絕陣破了。但三霄娘娘已經在黃河邊擺下九曲黃河陣，要替聞太師報仇。', 'r'],
      [P, '那就去黃河。', 'l'],
    ], '下一站：九曲黃河陣');
  }
  update(dt) {
    super.update(dt);
    if (this.eyes && this.boss && this.boss.kind === 'wenzhong') {
      for (const e of this.eyes) if (!e.alive && e.box) { const k = this.g.world.boxes.indexOf(e.box); if (k >= 0) this.g.world.boxes.splice(k, 1); e.box = null; this.onSteleBroken(e); this.bark('聞仲', '陣眼——！', 1.4); }
      const n = this.eyes.filter((e) => e.alive).length; this.boss.armor = n * 0.2;
      if (this.phase === 'boss') this.setObjective(n ? `擊碎陣眼（剩 ${n} 座，聞仲減傷 ${n * 20}%）` : '擊敗 聞太師・聞仲');
    }
  }
  onBossPhase(b) { if (b === this.boss && b.phase === 2) this.bark('聞仲', '天眼開——雷鳴九天！', 2.4); }
}
