# src/shared — 兩款遊戲共用的底層（P2）

規則（tools/check-boundaries.mjs 會檢查）：
- shared/ 只能 import `three`、`three/examples/...` 或 shared/ 內部檔案。
- 不可 import 任何遊戲模組（core/config.js、Game.js、fengshen/…），也不讀寫任何 localStorage 存檔。
- 數值（畫質表、鏡頭距離、震動強度）由各遊戲傳入，shared 不寫死遊戲數值。

| 模組 | 用途 | 機甲前線 | 神話封神 |
|---|---|---|---|
| render/renderer.js | 建立 WebGLRenderer、像素比、觸控裝置判斷、視窗縮放 | ✓ | ✓ |
| perf/QualityGovernor.js | 依 FPS 自動升降畫質 | ✓ | ✓ |
| perf/FpsMeter.js | FPS／幀耗時統計 | ✓（Game.perf 沿用） | ✓ |
| assets/binary.js | data URL／fetch／.glb.json 解碼 | ✓ | ✓ |
| assets/bones.js | 骨骼名稱正規化 | ✓ | ✓ |
| assets/gltf.js | GLB 載入（含 .glb.json） | — | ✓ |
| input/InputCore.js | 鍵盤、滑鼠、觸控雙搖桿、虛擬按鈕狀態 | ✓（Input 繼承） | ✓ |
| camera/shake.js | 鏡頭震動（trauma） | ✓ | ✓ |
| camera/FollowCamera.js | 跟隨／環繞鏡頭 | —（保留原鏡頭） | ✓ |
