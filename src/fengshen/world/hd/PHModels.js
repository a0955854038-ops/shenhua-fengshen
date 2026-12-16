// 載入 Poly Haven 模型（public/assets/ph/models/<id>.glb），合併成「每種材質一個幾何」以便實例化；尺寸正規化資訊一併回傳
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fitMaterial } from '../../../shared/render/texBudget.js';

const loader = new GLTFLoader(), cache = {};
export function loadPH(id) {
  if (cache[id]) return cache[id];
  return (cache[id] = new Promise((res) => {
    loader.load(`assets/ph/models/${id}.glb`, (gltf) => {
      const groups = new Map(); gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.normal) g.computeVertexNormals();
        const m = o.material; fitMaterial(m, 512, 256); if (m.map) m.map.anisotropy = 4; // 手機：場景小擺設的貼圖縮小（顏色 512、法線／粗糙度 256） if (m.transparent || m.alphaTest) { m.alphaTest = Math.max(m.alphaTest || 0, 0.4); m.transparent = false; m.side = THREE.DoubleSide; }
        if (!groups.has(m)) groups.set(m, []); groups.get(m).push(g.index ? g.toNonIndexed() : g);
      });
      const parts = [...groups].map(([m, list]) => [mergeGeometries(list), m]);
      const box = new THREE.Box3(); for (const [g] of parts) { g.computeBoundingBox(); box.union(g.boundingBox); }
      const size = box.getSize(new THREE.Vector3());
      res({ parts, height: size.y, radius: Math.max(size.x, size.z) / 2, minY: box.min.y });
    }, undefined, () => res(null));
  }));
}
