// 共用渲染器建立：手機關閉抗鋸齒、限制像素比；不含任何遊戲場景內容
import * as THREE from 'three';

export const isTouchDevice = () => matchMedia('(pointer: coarse)').matches;

export function createRenderer(container, { mobile = isTouchDevice(), shadowType = THREE.PCFShadowMap } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
  r.setSize(innerWidth, innerHeight); r.shadowMap.type = shadowType;
  container.appendChild(r.domElement);
  return r;
}
// cap：畫質表的像素比上限；手機另外不超過裝置像素比 1 倍以上
export function applyPixelRatio(renderer, cap, mobile) {
  const dpr = devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(dpr, cap) * (mobile ? Math.min(1, dpr) : 1));
  return renderer.getPixelRatio();
}
export function bindResize(renderer, camera, after) {
  const f = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); after && after(); };
  addEventListener('resize', f); return f;
}
