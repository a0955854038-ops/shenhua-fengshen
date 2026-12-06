// 跟隨／環繞鏡頭：yaw（水平）、pitch（俯角）、dist（距離）圍繞 target 平滑跟隨
import * as THREE from 'three';
export class FollowCamera {
  constructor(camera, { dist = 12, pitch = 0.45, yaw = 0, minPitch = 0.05, maxPitch = 1.3, minDist = 4, maxDist = 40, follow = 6, lookHeight = 1.2 } = {}) {
    Object.assign(this, { camera, dist, pitch, yaw, minPitch, maxPitch, minDist, maxDist, follow, lookHeight });
    this.target = new THREE.Vector3(); this.trauma = 0; this.shakeT = 0;
  }
  rotate(dyaw, dpitch = 0) { this.yaw += dyaw; this.pitch = Math.min(this.maxPitch, Math.max(this.minPitch, this.pitch + dpitch)); }
  zoom(k) { this.dist = Math.min(this.maxDist, Math.max(this.minDist, this.dist * k)); }
  update(dt, focus) {
    if (focus) this.target.lerp(focus, Math.min(1, dt * this.follow));
    const c = this.camera, t = this.target, cp = Math.cos(this.pitch);
    c.position.set(t.x + Math.sin(this.yaw) * cp * this.dist, t.y + Math.sin(this.pitch) * this.dist, t.z + Math.cos(this.yaw) * cp * this.dist);
    c.lookAt(t.x, t.y + this.lookHeight, t.z);
  }
  // 鏡頭前方（水平），給移動方向換算用
  forward(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
}
