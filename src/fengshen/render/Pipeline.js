// 正式渲染管線（第一關起逐步套用）：
//  • ACES 色調映射＋曝光、物理天空（Sky）＋由天空產生的環境光（PMREM IBL）
//  • 太陽方向光＋跟隨主角的陰影（依畫質 2048／1024／關閉）、半球補光
//  • 指數霧＋高度霧（霧集中在低處與遠方）
//  • 後製：泛光（高畫質）、色彩調校（飽和、對比、冷暖、暗角）、SMAA 抗鋸齒
//  • 動態解析度：依實際幀率在畫質允許的範圍內調整像素比
// 舊關卡（profile 'legacy'）維持原本的顯示方式，等美術升級後再切換成 'hd'。
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { PRESETS, loadArt } from './ArtConfig.js';

// ---- 高度霧：改寫 three 內建霧 ----
// HD 關卡用 HeightFog（同時標記 isFog 與 isFogExp2）：three 會把 near／far 傳進著色器，這裡把 near 當「霧濃度」、far 當「高度霧強度」，
// 兩個都是 uniform，可以即時調整。舊關卡用一般線性霧（THREE.Fog），走原本的公式不受影響。
export class HeightFog extends THREE.Fog { constructor(color, density, heightK) { super(color, density, heightK); this.isFogExp2 = true; } }
function installHeightFog() {
  if (THREE.ShaderChunk.__fsHeightFog) return; THREE.ShaderChunk.__fsHeightFog = true;
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth;\n varying float vFogWorldY;\n#endif\n';
  THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  #ifdef USE_INSTANCING
    vFogWorldY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;
  #else
    vFogWorldY = (modelMatrix * vec4(transformed, 1.0)).y;
  #endif
#endif
`;
  // Sprite 的頂點著色器沒有 transformed（之前會編譯失敗：連線名牌等 Sprite 在有高度霧的關卡消失），改用物件中心高度
  THREE.ShaderLib.sprite.vertexShader = THREE.ShaderLib.sprite.vertexShader.replace('#include <fog_vertex>', '#ifdef USE_FOG\n  vFogDepth = - mvPosition.z;\n  vFogWorldY = modelMatrix[3].y;\n#endif');
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying float vFogWorldY; uniform float fogNear; uniform float fogFar;\n#endif\n';
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogNear * fogNear * vFogDepth * vFogDepth );
    fogFactor *= mix( 1.0, exp( - max( vFogWorldY, 0.0 ) * 0.045 ), fogFar );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;
}

// ---- 色彩調校（顯示空間）：飽和、對比、冷暖、暗部提亮、暗角 ----
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, saturation: { value: 1 }, contrast: { value: 1 }, warmth: { value: 0 }, lift: { value: 0 }, vignette: { value: 0.3 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float saturation, contrast, warmth, lift, vignette; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, saturation);
      col = (col - 0.5) * contrast + 0.5; col += vec3(warmth, warmth * 0.35, -warmth);
      col = col + lift * (1.0 - col);
      vec2 d = vUv - 0.5; col *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a); }`,
};

export class Pipeline {
  constructor(renderer, scene, camera, { quality = 'medium', mobile = false } = {}) {
    Object.assign(this, { renderer, scene, camera, mobile });
    this.art = loadArt(); this.profile = 'legacy'; this.setQuality(quality, true);
    installHeightFog();
    this.sunDir = new THREE.Vector3();
    this.dyn = { acc: 0, n: 0, t: 0, ratio: null };
    this.stats = { fps: 0, ratio: 1, calls: 0, tris: 0 };
    this._castT = 0;
  }
  setQuality(q, init) {
    this.qName = PRESETS[q] ? q : 'medium'; this.P = PRESETS[this.qName];
    if (!init && this.profile === 'hd') { this.teardown(); this.setupHD(); }
  }
  // ---- 切換關卡顯示方式 ----
  use(profile) {
    if (profile === this.profile) { if (profile === 'hd') this.attachSceneParts(); return; }
    if (this.profile === 'hd') this.teardown();
    this.profile = profile; this.dyn = { acc: 0, n: 0, t: 0, ratio: null };
    if (profile !== 'hd') this.renderer.shadowMap.autoUpdate = true;
    if (profile === 'hd') this.setupHD(); else this.setupLegacy();
  }
  setupLegacy() {
    const r = this.renderer; r.toneMapping = THREE.NoToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = false;
    this.scene.environment = null; this.composer = null;
  }
  setupHD() {
    const r = this.renderer, A = this.art, P = this.P;
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = A.exposure;
    r.shadowMap.enabled = P.shadow > 0; r.shadowMap.type = P.shadowSoft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; r.shadowMap.needsUpdate = true;
    // 天空
    this.sky = new Sky(); this.sky.scale.setScalar(280); this.sky.material.depthWrite = false; this.sky.renderOrder = -10; this.sky.frustumCulled = false;
    // 太陽、補光
    this.sun = new THREE.DirectionalLight(A.sunColor, A.sunIntensity); this.sun.name = 'pipelineSun';
    this.sun.castShadow = P.shadow > 0;
    if (P.shadow) { const s = this.sun.shadow; s.mapSize.set(P.shadow, P.shadow); const R = A.shadowRange / 2; Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 220 }); s.camera.updateProjectionMatrix(); s.bias = A.shadowBias; s.normalBias = A.shadowNormalBias; }
    this.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x4a4030, A.hemiIntensity);
    this.attachSceneParts();
    this.applyArt(true);
    this.buildComposer();
  }
  attachSceneParts() {
    for (const o of [this.sky, this.sun, this.sun && this.sun.target, this.hemi]) if (o && o.parent !== this.scene) this.scene.add(o);
  }
  teardown() {
    for (const o of [this.sky, this.sun, this.sun && this.sun.target, this.hemi]) if (o && o.parent) o.parent.remove(o);
    if (this.sun) this.sun.dispose(); if (this.envRT) { this.envRT.dispose(); this.envRT = null; }
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    this.scene.environment = null; this.sky = this.sun = this.hemi = null;
  }
  buildComposer() {
    const P = this.P; if (!P.post) { this.composer = null; return; }
    const r = this.renderer, size = r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 0 });
    const c = new EffectComposer(r, rt); c.addPass(new RenderPass(this.scene, this.camera));
    if (P.bloom) { this.bloom = new UnrealBloomPass(size, this.art.bloomStrength, this.art.bloomRadius, this.art.bloomThreshold); c.addPass(this.bloom); } else this.bloom = null;
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader); c.addPass(this.grade);
    if (P.smaa) c.addPass(new SMAAPass(size.x * r.getPixelRatio(), size.y * r.getPixelRatio()));
    this.composer = c; this.applyArt();
  }
  // 參數套用（面板即時調整時也呼叫）；rebuildEnv：太陽或天空改變時重算環境光
  applyArt(rebuildEnv) {
    const A = this.art, r = this.renderer; if (this.profile !== 'hd' || !this.sky) return;
    r.toneMappingExposure = A.exposure;
    const u = this.sky.material.uniforms; u.turbidity.value = A.skyTurbidity; u.rayleigh.value = A.skyRayleigh; u.mieCoefficient.value = A.skyMie; u.mieDirectionalG.value = A.skyMieG;
    const phi = THREE.MathUtils.degToRad(90 - A.sunElevation), theta = THREE.MathUtils.degToRad(A.sunAzimuth);
    this.sunDir.setFromSphericalCoords(1, phi, theta); u.sunPosition.value.copy(this.sunDir);
    this.sun.color.set(A.sunColor); this.sun.intensity = A.sunIntensity; this.hemi.intensity = A.hemiIntensity;
    if (this.sun.castShadow) { const s = this.sun.shadow; s.bias = A.shadowBias; s.normalBias = A.shadowNormalBias; const R = A.shadowRange / 2; Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R }); s.camera.updateProjectionMatrix(); }
    if (!(this.scene.fog instanceof HeightFog)) this.scene.fog = new HeightFog(A.fogColor, A.fogDensity, A.heightFog);
    this.scene.fog.color.set(A.fogColor); this.scene.fog.near = A.fogDensity; this.scene.fog.far = A.heightFog;
    this.scene.environmentIntensity = A.envIntensity;
    if (this.grade) { const g = this.grade.uniforms; g.saturation.value = A.saturation; g.contrast.value = A.contrast; g.warmth.value = A.warmth; g.lift.value = A.lift; g.vignette.value = A.vignette; }
    if (this.bloom) { this.bloom.strength = A.bloomStrength; this.bloom.threshold = A.bloomThreshold; this.bloom.radius = A.bloomRadius; }
    if (rebuildEnv || !this.envRT) this.rebuildEnv();
  }
  rebuildEnv() {
    if (!this.P.envMap) { this.scene.environment = null; return; }
    const pm = new THREE.PMREMGenerator(this.renderer), es = new THREE.Scene(), sky = new Sky(); sky.scale.setScalar(1000);
    const a = this.sky.material.uniforms, b = sky.material.uniforms; for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) b[k].value = a[k].value; b.sunPosition.value.copy(a.sunPosition.value);
    es.add(sky);
    // 地面反光（讓環境光下半部偏暖土色，不會整片天空藍）
    const g = new THREE.Mesh(new THREE.CircleGeometry(900, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a3626 })); g.position.y = -5; es.add(g);
    if (this.envRT) this.envRT.dispose(); this.envRT = pm.fromScene(es, 0, 0.1, 2000); pm.dispose(); sky.material.dispose(); g.geometry.dispose(); g.material.dispose();
    this.scene.environment = this.envRT.texture;
  }
  // ---- 每幀 ----
  update(dt, focus) {
    if (this.profile !== 'hd') return;
    this.sky.position.copy(this.camera.position);
    if (this.sun) { // 陰影跟著主角，並對齊陰影貼圖的像素格，避免移動時陰影邊緣閃爍
      const R = this.art.shadowRange, texel = this.P.shadow ? R / this.P.shadow : 1, fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
      this.sun.target.position.set(fx, 0, fz); this.sun.position.set(fx + this.sunDir.x * 100, this.sunDir.y * 100, fz + this.sunDir.z * 100); this.sun.target.updateMatrixWorld();
    }
    // 角色、妖怪等動態物件：自動開啟投射陰影（特效粒子、透明物件不投影）
    if ((this._castT -= dt) <= 0 && this.sun && this.sun.castShadow) {
      this._castT = 0.5; this.scene.traverse((o) => { if (o.isMesh && !o.userData.noShadow && o.castShadow === false && o.userData.castAuto !== false) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && !m.transparent && !m.isShaderMaterial && (o.isSkinnedMesh || o.userData.dyn || (m.isMeshStandardMaterial && !o.userData.static))) o.castShadow = true; else o.userData.castAuto = false; } });
    }
    // 手機中畫質：陰影隔一幀更新一次（角色移動仍然跟得上，GPU 負擔減半）
    if (this.sun && this.sun.castShadow) { const every = this.P.shadowEvery || 1; this.renderer.shadowMap.autoUpdate = every === 1; if (every > 1) { this._sf = (this._sf || 0) + 1; if (this._sf % every === 0) this.renderer.shadowMap.needsUpdate = true; } }
    this.dynamicResolution(dt);
  }
  dynamicResolution(dt) {
    const D = this.dyn, P = this.P; if (this.locked) return;
    D.acc += dt; D.n++; D.t += dt; if (D.t < 1.0) return;
    const fps = D.n / D.acc; D.acc = 0; D.n = 0; D.t = 0; this.stats.fps = fps;
    const r = this.renderer, dpr = Math.min(devicePixelRatio || 1, P.pixelMax);
    if (D.ratio == null) D.ratio = dpr;
    let next = D.ratio;
    if (fps < P.targetFps * 0.88) next = Math.max(P.pixelMin, D.ratio - (fps < P.targetFps * 0.6 ? 0.15 : 0.06));
    else if (fps > P.targetFps * 0.98 && D.ratio < dpr) next = Math.min(dpr, D.ratio + 0.04);
    if (Math.abs(next - D.ratio) > 0.01) { D.ratio = next; this.setPixelRatio(next); }
    this.stats.ratio = D.ratio;
    // 已經降到最低解析度仍然太慢（連續 4 秒）→ 通知遊戲降一級畫質
    D.slow = (D.ratio <= P.pixelMin + 0.01 && fps < P.targetFps * 0.72) ? (D.slow || 0) + 1 : 0;
    if (D.slow >= 4 && this.onTooSlow) { D.slow = -6; this.onTooSlow(fps); }
  }
  setPixelRatio(v) {
    const r = this.renderer; r.setPixelRatio(v); const s = r.getSize(new THREE.Vector2());
    if (this.composer) { this.composer.setPixelRatio(v); this.composer.setSize(s.x, s.y); }
  }
  resize(w, h) { if (this.composer) this.composer.setSize(w, h); }
  render() {
    if (this.profile === 'hd' && this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    const i = this.renderer.info.render; this.stats.calls = i.calls; this.stats.tris = i.triangles;
  }
}
