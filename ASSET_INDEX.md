# 素材索引
妖獸、場景、武器（三尖兩刃刀）為程式自製；音效與內建背景音樂為程式即時合成（audio/Bgm.js）。GM 編輯器上傳的自訂音樂只存在使用者瀏覽器，不進專案。

## 角色模型（使用者提供，2026-12-04）
| 遊戲內檔案 | 原始檔 | 內容 | 來源／授權 | 處理 |
|---|---|---|---|---|
| public/models/yangjian_h.glb | 凡身楊戩_3_anim.glb | 人形楊戩＋7 段動畫 | 使用者提供（使用者自行製作／取得，授權由使用者確認） | 貼圖 4096→1024 WebP、量化 |
| public/models/yangjian_d.glb | 神化楊戩_1_anim.glb | 神化楊戩＋7 段動畫 | 同上 | 同上 |
| public/models/daji_h.glb | 凡身妲己.glb | 人形妲己（無動畫） | 同上 | 同上 |
| public/models/daji_d.glb | 神化妲己_3_anim.glb | 九尾天狐＋7 段動畫 | 同上 | 同上 |
| public/models/nezha_h.glb | 凡身哪吒_anim.glb | 人形哪吒（含火尖槍）＋7 段動畫 | 使用者提供（2026-12-05） | 貼圖 4096→1024 WebP、量化 |
| public/models/nezha_d.glb | 神化哪吒_武器已綁定.glb | 神化哪吒（劍、長槍綁在手骨）＋7 段動畫＋2 段武器綁定 | 同上 | 同上 |
| public/models/leizhenzi_h.glb | 凡身雷震子_anim.glb | 人形雷震子＋8 段動畫（含 Fly） | 同上 | 同上 |
| public/models/leizhenzi_d.glb | 神化雷震子_anim.glb | 神化雷震子（雷翼）＋8 段動畫（含 Fly） | 同上 | 同上 |
| public/models/villager_m.glb | 村男1.glb | 村男＋4 段動畫 | 同上 | 貼圖 2048→512 WebP、量化 |
| public/models/villager_f.glb | 村女1.glb | 村女＋5 段動畫 | 同上 | 同上 |

原始檔在 神話封神\素材下載\（不進 Git）。若模型是用 AI 生成或動作庫服務製作，商用前請確認該服務的授權條款並補記在此。
導入外部素材時，在此記錄：檔案、來源網址、作者、版本、授權、商用、署名義務、處理方式。

## 技能特效（開源，2026-12-05）
| 遊戲內檔案 | 來源 | 授權 | 處理 |
|---|---|---|---|
| public/vfx/vfx_atlas.png | Kenney Particle Pack 1.1（Kenney Vleugels，https://kenney.nl/assets/particle-pack，GitHub 鏡像 https://github.com/Calinou/kenney-particle-pack）挑 16 張 | CC0（公眾領域，可商用，不需標示）；授權文字 public/vfx/KENNEY_LICENSE.txt | tools/build-vfx-atlas.mjs：轉灰階、256px、拼 4×4 |
| public/vfx/pfx/*.webp、manifest.json | pixelfx 0.3.1（Patch，https://github.com/patch-gg/pixelfx，commit 5294518）挑 18 個特效渲染 | MIT（Copyright (c) 2026 Patch、Hugo Duprez；部分改編自 Sprite Fusion、Hollow Crown，皆 MIT）；授權與 NOTICE 在 public/vfx/pfx/PIXELFX_LICENSE.txt、PIXELFX_NOTICE.txt。Patch Pixel 字型不在 MIT 範圍，**未使用** | tools/build-pixelfx.mjs：去前搖、裁邊、最多 24 幀、無損 WebP；妲己狐火改粉紅、雷震子雷電改金色（pixelfx 調色盤參數） |

## 第四、五關（2026-12-05）
沒有新增外部素材。地圖（軒轅墳、朝歌）、妖獸（殭屍、骷髏、商軍、妖狐…）、Boss（九頭雉雞精、玉石琵琶精、九尾妖狐）全部是程式碼產生的幾何模型（自製），背景音樂為程式即時合成；之後可換成使用者提供的 GLB。
- 敖丙：凡身敖炳_anim.glb、神化敖炳_anim.glb（使用者提供，E:\神話封神\動作模型），最佳化後 public/models/aobing_h.glb、aobing_d.glb。
- 神化楊戩_武器已綁定.glb → yangjian_d；神化哪吒_1_anim.glb → nezha_d；嘯天犬_anim.glb → xiaotian（使用者提供，2026-12-06）。
- 夔_anim.glb → kui_boss（使用者提供，2026-12-06）。
- 凡身黃天化_anim.glb、神化黃天化_anim.glb → huangtianhua_h/d（使用者提供，2026-12-06）；八角玉銅錘依使用者設定圖程序化製作。

## 音樂（使用者提供，public/music/）
| 檔案 | 原檔名 | 用途 |
|---|---|---|
| music/menu.mp3 | 封神一念.mp3 | 選角畫面片頭曲 |
| music/stage1.mp3 | 天降衝突.mp3 | 第一關 |
| music/stage2.mp3 | 東龍宮.mp3 | 第二關 |
| music/stage3.mp3 | 灵洞寻踪.mp3 | 第三關 |
| music/stage4.mp3 | 边关夜鼓.mp3 | 第四關 |

## 2026-12-07 模型替換（使用者提供，tools/optimize-models.mjs 最佳化）
| public/models/pheasant_boss.glb | 九頭雉雞精_anim.glb | 第四關 Boss（8 段動畫，含 Screech 登場嘶鳴） |
| public/models/leizhenzi_d.glb | 神化雷震子_1_anim.glb | 神化雷震子新版（含 Fly；武器骨 Bone_017） |

## 2026-12-08 第一關正式美術
- 建築、橋、牌樓、燈籠、香爐、亭子、祭壇、松樹、竹子、岩石、草叢：程式產生（src/fengshen/world/hd/），無外部素材。
- 程序化替代 PBR 貼圖：瀏覽器內生成（src/fengshen/render/Materials.js、world/Terrain.js）。
- 已匯入：Poly Haven（polyhaven.com，CC0 1.0）貼圖 18 組（WebP）、模型 27 個（減面＋WebP 貼圖），共約 27 MB → public/assets/ph/（tools/import-polyhaven.mjs 產生 manifest.json 與 LICENSE.txt；HDRI 未打包，天空用程序化 Sky）。
- UI 套件：lil-gui（MIT，npm）。開發工具：meshoptimizer（MIT，npm，只在匯入時使用）。
| music/stage5.mp3 | 月落在遠方.mp3 | 第五關（使用者提供） |
| music/stage6.mp3 | 战鼓催征.mp3 | 第六關（使用者提供，G:\配樂） |
| music/stage7.mp3 | 暗影祭壇.mp3 | 第七關（使用者提供） |
| music/stage8.mp3 | 霜庭序曲.mp3 | 第八關（使用者提供） |
| music/stage9.mp3 | 剑起前夕.mp3 | 第九關（使用者提供，G:\配樂） |
| music/stage10.mp3 | 破晓征途.mp3 | 第十關（使用者提供，G:\配樂） |
| models/yangjian_s、nezha_s、aobing_s、leizhenzi_s、huangtianhua_s.glb | 獸神化*_anim.glb（敖丙用 獸神化敖炳_飛行_anim.glb，含 Fly 動作） | 獸神化獸形（使用者提供，G:\獸神化；tools/optimize-models.mjs 由約 65MB 壓到約 3MB） |
- G:\神話封神Boss（使用者提供 Meshy 綁骨模型，2026-12-13；動作由 tools/boss-anim.mjs 產生）：Peacock_Sovereign → kongxuan_boss（孔宣）、The_Jeweled_Phoenix_Majesty → kongxuan_s2（五色神雀）、Thunder_Sovereign_Concept_Art → wenzhong_boss（聞仲）、Thunder_Emperor_s_Celestial_Kirin → wenzhong_s2（騎墨麒麟）、Celestial_Empress_of_the_Azure_Veil → yunxiao_boss（雲霄）、Celestial_Pagoda_Guardian → duobao_boss（多寶道人）、Golden_Dragon_Empress → jinling_boss（金靈聖母）、Celestial_Sword_Sage → tongtian_boss（通天教主）、Amethyst_Celestial_Guardian → tongtian_s2（紫黑劍龍）。
- G:\神話封神Boss\新設計與重新設計（2026-12-13）：Golden_Phoenix_Empress → qiongxiao_boss（瓊霄）、Jade_Tempest_Empress → bixiao_boss（碧霄）；Celestial_Pagoda_Guardian／Celestial_Sword_Sage／Golden_Dragon_Empress 重新設計版取代 duobao_boss／tongtian_boss／jinling_boss。

- 2026-12-15：yangjian_h／yangjian_d／yangjian_s.glb 加上三段普攻動作 Combo1～3（tools/boss-anim.mjs 程序化產生，原有動作不變）；yangjian_d 另修正綁骨權重（右手下 Bone_083～090 原本綁到披風下擺與飄帶，改綁胸口／腰部，tools/fix-arm-weights.mjs）。

- 2026-12-15：public/models/wpn_yangjian、wpn_nezha、wpn_daji、wpn_aobing、wpn_leizhenzi、wpn_huangtianhua.glb ← 使用者提供 武器.glb（六把武器合成一個網格，tools/split-weapons.mjs 拆開、擺正、貼圖 4096→1024 WebP、量化，約 62MB → 每把約 0.9MB）。三尖兩刃刀、火尖槍、九尾狐靈扇、冰龍戟、雷神棍、玉金錘。
- 同日：nezha_d 移除模型自帶的槍（nezha_h 使用者要求保留原本的小槍）、yangjian_d 移除自帶長槍節點（tools/remove-part.mjs），改拿上面的武器模型。

- 2026-12-16：素材檔沒有更動；手機上載入時才縮小貼圖（src/shared/render/texBudget.js），原始檔不變。
- 2026-12-16：wpn_*.glb 重新拆分（握把對齊柄的中心線）；yangjian_h.glb 手指改為握拳（tools/curl-fingers.mjs）並重新產生 Combo1～3。
- 2026-12-18：public/models/pipa_boss.glb ← 使用者上傳 琵琶精.glb（第五關中頭目 玉石琵琶精；程序化動作、貼圖 1024 WebP）。
