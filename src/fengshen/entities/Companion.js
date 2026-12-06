// 嘯天犬：楊戩的輔助神犬（GLB xiaotian）。跟在主角身旁、自動撲咬附近的妖怪；
// 每 12 秒，身邊有 2 隻以上妖怪時發動「天狗嘯月」：仰天長嘯（Howl），震暈周圍妖怪。主角神化時體型變大、攻擊提高。不會受傷。
import * as THREE from 'three';
import { Ally } from '../story/StoryBase.js';
import { GlbView } from './CharacterModels.js';

export class Companion extends Ally {
  constructor(g, asset, x, z) {
    super(g, 'xiaotian', null, x, z, '嘯天犬', 4); // slot 4：主角左後方近處
    g.scene.remove(this.obj); this.view = new GlbView('xiaotian', asset, { height: 1.05, weapon: false }); this.obj = this.view.root; g.scene.add(this.obj);
    this.active = true; this.howlCd = 6; this.howlT = -1; this.side = -1;
  }
  get atk() { return this.g.hero.divine ? 26 : 18; }
  update(dt, frozen) {
    const g = this.g, h = g.hero;
    this.obj.scale.setScalar(THREE.MathUtils.lerp(this.obj.scale.x, h.divine ? 1.35 : 1, Math.min(1, dt * 4)));
    if (this.howlT >= 0) { // 天狗嘯月
      this.howlT += dt;
      if (this.howlT >= 0.45 && !this.howled) {
        this.howled = true; g.fx.shock(this.pos, 7, 0x9ad8ff); g.fx.pfx.play('thunderclap', this.pos, { size: 1, speed: 1.4 }); g.shake(0.25); g.fx.sound('orb');
        for (const e of g.enemies) { if (!e.alive || e.T.static || e.state === 'intro') continue; const dx = e.pos.x - this.pos.x, dz = e.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 7) e.takeHit(Math.round(this.atk * 0.6), false, new THREE.Vector3(dx / (d || 1), 0, dz / (d || 1)), 4, 1.4, false, g); }
      }
      if (this.howlT > 1.3) { this.howlT = -1; this.fs.state = 'idle'; }
      this.obj.position.copy(this.pos); this.obj.rotation.y = this.yaw; this.view.update(dt); return;
    }
    this.howlCd -= dt;
    if (!frozen && this.howlCd <= 0 && this.fs.state !== 'attack') {
      const near = g.enemies.filter((e) => e.alive && !e.T.static && Math.hypot(e.pos.x - this.pos.x, e.pos.z - this.pos.z) < 6.5).length;
      if (near >= 2) { this.howlCd = 12; this.howlT = 0; this.howled = false; this.view.play('Howl', { loop: false, restart: true, key: 'howl' }); g.fx.number(this.pos, '嘯天犬・天狗嘯月', 'skillname'); return; }
    }
    super.update(dt, frozen);
  }
}
