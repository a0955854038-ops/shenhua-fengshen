# 神話封神：多人連線與上線發布

## 一、四人連線怎麼玩
1. 選角畫面按「🌐 多人連線（最多 4 人）」。
2. 一個人按「建立房間」，把畫面上的房號（例如 `K7Q2`）告訴朋友；朋友輸入房號按「加入」。
   - 也可以直接分享網址：在網址後面加 `?room=房號`（例：`https://你的網址/?room=k7q2`），打開就自動進房。
3. 每個人各自選角色（同一個角色也可以）。
4. 房主（最早進房的人）選好關卡，按「開始連線」，所有人一起進關。通關後由房主按「下一關」。

連線規則（房主權威）：
- 房主那台跑劇情、妖怪與 Boss；其他人看到的妖怪是同步過來的。
- 誰打到妖怪都算：傷害送到房主那邊扣血。
- 妖怪會挑最近的玩家打；被打的人自己扣血，格擋、閃避照樣有效。
- Boss 的預警圈、彈幕、招式特效都會同步。
- 中途加入的人會自動進到房主正在玩的關卡。
- 目前不同步的部分：劇情裡的 NPC 夥伴與村民只有房主看得到；過場鏡頭只在房主畫面。

## 二、玩家需要登入 claude.ai 嗎？
- **自架網站：不用。** 任何人打開你的網址就能單人玩，也能連線四人玩。
- **claude.ai 的網址：** 你可以在「分享」選單把遊戲設成公開，拿到連結的人不用登入也能**單人**玩；但 claude.ai 的連線功能只開放給登入、而且被分享的人，所以不登入的人不能連線。

## 三、兩種連線方式
| | 在 claude.ai 上玩 | 自架網站 |
|---|---|---|
| 網址 | claude.ai 的 artifact 網址 | 你自己的網址（例：Render、Fly.io、自家主機） |
| 誰能連線 | 需要登入 claude.ai，並且被你從「分享」選單分享到這個遊戲的人 | 任何拿到網址的人（不用帳號） |
| 公開連結的訪客 | 可以單人玩，**不能連線** | 可以連線 |
| 需要的東西 | 不用額外設定 | 一台能跑 Node.js 的主機（免費方案就可以） |

遊戲會自動選：在 claude.ai 裡用 claude.ai 的連線；在自架網站用同網站的 `/coop` 伺服器。
也可以手動指定伺服器：網址加 `?server=wss://你的伺服器/coop`。

## 四、自架網站（讓任何人都能連線）
專案已經附好伺服器 `server/index.mjs`：同一個服務同時提供遊戲網頁和連線（WebSocket `/coop`）。

### 在自己電腦試
```bash
npm install
npm run build
npm start            # http://localhost:3000
```
同一個區網的朋友可以用 `http://你的電腦IP:3000` 連進來。

### 上傳到外網（以 Render.com 免費方案為例）
> 最快：repo 裡已附 `render.yaml`，在 Render 選 New → Blueprint → 選你的 GitHub repo，按確定就會自動部署。下面是手動設定的步驟。

1. 把原始碼推到 GitHub（`git push`）。
2. Render → New → Web Service → 選這個 repo。
3. 設定：
   - Build Command：`npm install && npm run build`
   - Start Command：`npm start`
4. 部署完成後會拿到 `https://xxx.onrender.com`，把這個網址給朋友就能一起玩。
   - 免費方案閒置一段時間會休眠，第一次打開要等 30～60 秒。

其他平台也一樣，只要能跑 Node.js 並支援 WebSocket（Fly.io、Railway、自家主機＋Cloudflare Tunnel 都可以）。
GitHub Pages／Netlify 這類「只放靜態網頁」的服務可以放遊戲本體，但沒有連線伺服器；要連線得另外架 `server/index.mjs`，再用 `?server=wss://…/coop` 指過去。

### 注意
- 模型檔很大（public/models），確認有一起推上 GitHub（或用 Git LFS）。
- GM 編輯器 `gm.html` 也會一起公開；正式上線前建議加密碼或拿掉。
