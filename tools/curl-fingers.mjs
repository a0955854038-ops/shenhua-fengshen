// 讓角色握拳（拿武器用）：把手指骨頭的預設姿勢改成彎曲（原本的動作不動手指，所以全部動作都會變成握著）。
// 並算出「拳頭中心」在掌心骨頭座標中的位置，給遊戲掛武器（MODELS.<id>.gripOffset）。
// 用法：node tools/curl-fingers.mjs in.glb out.glb '{"palm":"Bone_056","fingers":["Bone_069","Bone_068","Bone_067"],"thumb":["Bone_066","Bone_065","Bone_064"],"angles":[70,80,60],"thumbAngles":[20,25,15]}'
// 彎曲方向：四指往掌心那面（拇指那側）捲；角度單位＝度
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const [, , src, dst, optS] = process.argv; const opt = JSON.parse(optS);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS); const doc = await io.read(src); const root = doc.getRoot();
const skin = root.listSkins()[0], J = skin.listJoints(), ibm = skin.getInverseBindMatrices();
const node = (n) => { const j = J.find((x) => x.getName() === n); if (!j) throw new Error('no bone ' + n); return j; };
const bindW = (j) => new THREE.Matrix4().fromArray(ibm.getElement(J.indexOf(j), [])).invert(); // 綁定姿勢的世界矩陣（網格空間）
const pos = (j) => new THREE.Vector3().setFromMatrixPosition(bindW(j)), rotW = (j) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(bindW(j)));
const F = opt.fingers.map(node), T = (opt.thumb || []).map(node), palm = node(opt.palm);
const fDir = pos(F[F.length - 1]).sub(pos(F[0])).normalize(); // 四指方向
const tOff = (T.length ? pos(T[0]) : pos(palm)).sub(pos(F[0])); const n = tOff.sub(fDir.clone().multiplyScalar(tOff.dot(fDir))).normalize(); // 掌心方向（往拇指那側，垂直四指）
const axis = new THREE.Vector3().crossVectors(fDir, n).normalize(); // 繞這個軸轉正角度＝四指往掌心捲
// 在綁定姿勢的世界座標轉 d，換成骨頭本地：q_new = q_rest * Wr⁻¹ * d * Wr（和 tools/boss-anim.mjs 同樣的寫法）
const bend = (j, deg) => { const Wr = rotW(j), d = new THREE.Quaternion().setFromAxisAngle(axis, deg * Math.PI / 180); const q = new THREE.Quaternion(...j.getRotation()).multiply(Wr.clone().invert().multiply(d).multiply(Wr)); j.setRotation(q.toArray()); };
F.forEach((j, i) => bend(j, opt.angles[i] ?? opt.angles[opt.angles.length - 1]));
T.forEach((j, i) => bend(j, (opt.thumbAngles || [])[i] ?? 0));
// 拳頭中心：手指彎好之後，掌心＋各節手指（節點的世界位置）取平均＝手指圍起來的空間；換成掌心骨頭的本地座標
const wp = (j) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(j.getWorldMatrix()));
const pts = [palm, ...F].map(wp); const c = pts.reduce((t, p) => t.add(p), new THREE.Vector3()).divideScalar(pts.length);
const local = c.clone().applyMatrix4(new THREE.Matrix4().fromArray(palm.getWorldMatrix()).invert());
await io.write(dst, doc);
console.log(JSON.stringify({ gripOffset: local.toArray().map((v) => +v.toFixed(4)), axis: axis.toArray().map((v) => +v.toFixed(3)), palmNormal: n.toArray().map((v) => +v.toFixed(3)) }));
