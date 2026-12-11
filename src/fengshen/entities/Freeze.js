// 結凍：敵人被冰封時不能移動、不能出招，外面包一層半透明冰塊（Boss 結凍時間較短）
import * as THREE from 'three';
let GEO = null, MAT = null;
export function freezeEnemy(e, time) {
  const t = e.isBoss ? time * 0.45 : time; if (!(t > 0) || !e.alive) return;
  e.frozenT = Math.max(e.frozenT || 0, t);
  if (e.state === 'windup' || e.state === 'attack' || e.state === 'dash') e.setState('chase'); // 打斷蓄力
  if (e.hideWarn) e.hideWarn(); if (e.v && e.v.ring) e.v.ring.material.opacity = 0;
}
// 每幀呼叫；回傳 true 表示還在結凍（呼叫端略過 AI）
export function updateFrozen(e, dt, group) {
  if (!(e.frozenT > 0) || !e.alive) { if (e._ice) e._ice.visible = false; return false; }
  e.frozenT -= dt;
  if (!e._ice) {
    GEO = GEO || new THREE.IcosahedronGeometry(1, 1);
    MAT = MAT || new THREE.MeshStandardMaterial({ color: 0xaee8ff, emissive: 0x1d5f80, emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false, flatShading: true });
    // 依模型實際大小包住（世界座標量好再換回群組的本地座標，群組本身可能有縮放）
    group.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3()), sc = group.getWorldScale(new THREE.Vector3());
    const hw = Math.min(size.y, (e.T.height || 2) * 1.6) || 2, rw = Math.max(0.6, Math.min(Math.max(size.x, size.z), hw * 1.2) * 0.62);
    e._ice = new THREE.Mesh(GEO, MAT); e._ice.scale.set(rw / sc.x, hw * 0.6 / sc.y, rw / sc.z); e._ice.position.set(0, (box.min.y - group.getWorldPosition(new THREE.Vector3()).y + hw * 0.5) / sc.y, 0); e._ice.renderOrder = 2; group.add(e._ice);
  }
  e._ice.visible = e.frozenT > 0; e._ice.rotation.y += dt * 0.3;
  return e.frozenT > 0;
}
