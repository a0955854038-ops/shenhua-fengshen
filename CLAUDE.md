# 《神話封神》— Claude 工作說明

- 中國神話 3D 即時動作 RPG（Three.js r170 + Vite 6），瀏覽器遊玩，PC 鍵鼠＋Android 觸控。
- 2026-12-02 從《機甲前線》專案（mech-shooter）拆分為獨立專案；兩款遊戲程式、存檔、後台完全分離。
- 回覆使用繁體中文；盡量省 token，不重讀已讀過的檔案。
- 規格書：docs/FENGSHEN_SPEC_v1.0.txt；開發紀錄：docs/FENGSHEN_DLC.md；目前狀態：PROJECT_STATE.md。
- 模型：角色用使用者提供的 GLB（public/models/，見 ASSET_INDEX.md；原始檔→ node tools/optimize-models.mjs <資料夾>）；妖獸、場景自製程序化。不用開源角色模型。導入任何外部素材前先核對作者、授權、商用、署名，記到 ASSET_INDEX.md。
- 存檔 key 只用 fengshen.*.v1（含 schemaVersion）；絕不讀寫《機甲前線》的 mechfront.*。
- 結構：src/fengshen（遊戲）、src/shared（底層：渲染、輸入、鏡頭、畫質、資源解碼；不可依賴遊戲，`npm run check:boundaries` 檢查）。
- 每次改動：npm run build → npm run serve（另一個終端）→ npm test，全部通過再提交。Git 版本管理，不另存 v2/final 複本。
- 重大架構變更、付費操作、不可逆刪除前先問使用者。
- GM 編輯器：gm.html（src/gm/gm.js）；可編輯區塊在 src/fengshen/admin.js SECTIONS，存 fengshen.admin.v1。新增可調數值時放進 config.js 並登記到 SECTIONS。
