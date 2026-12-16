# 巷口代買｜校園代買前端原型

原生 HTML、CSS、JavaScript 前端。登入使用 Firebase Authentication 的 Google OAuth；店家、訂單和管理資料目前仍由 `localStorage` 展示，付款也不會實際扣款。Google 帳號首次登入會建立「待核驗」學生帳號。

## 啟用 Google 登入

GitHub Pages 是靜態主機，Firebase Web App 的用戶端設定已填入 [src/firebase-config.js](src/firebase-config.js)。這些 Web 設定值（`apiKey`、`authDomain`、`projectId`、`appId`）會公開給瀏覽器，**不要填入 service account 私鑰或其他伺服器密鑰**。

1. Firebase 專案已有 Web App，且 **Authentication → Sign-in method** 的 Google 提供者已啟用。
2. `localhost` 和 `sam2598580-lgtm.github.io` 已列在 Authentication 授權網域。
3. 程式推送部署後，按「使用 Google 帳號登入」；登入後會進入待核驗狀態。

登入程式已連到 Firebase 專案；Google 提供者及 Pages 授權網域已設定。本機真實 Google 登入與重新整理恢復已通過，公開版需在程式部署後重測。

## 尚未提供的正式服務

目前登入 token 只用來確認 Google 身分；學生核驗、管理者權限、訂單、付款和通知並沒有伺服器端儲存或授權。前端 `localStorage` 只用於課程展示資料，不可用來保護真實個資、訂單或管理功能。正式上線需接上可信任後端（例如 Firebase Auth + Firestore），並以 Security Rules 驗證 Firebase UID 與角色。

## 本機執行

需要 Node.js 20 或更新版本：

```sh
node server.js
```

瀏覽器開啟 `http://localhost:4173`（Firebase 已授權的本機網域）。展示帳號僅供流程體驗；登入狀態與展示資料保存在瀏覽器 `localStorage`。

## 測試

```sh
node --test
```

## GitHub Pages 與交付

公開網站：[巷口代買 GitHub Pages](https://sam2598580-lgtm.github.io/class_1204/)

測試表、驗收報告、三分鐘操作體驗影片及三頁簡報位於：

- [操作試驗檢核表](testing/執行版_2026-12-16/操作試驗檢核表.csv)
- [AI技術檢核表](testing/執行版_2026-12-16/AI技術檢核表.csv)
- [系統測試與驗收報告](testing/執行版_2026-12-16/系統測試與驗收報告.md)
- [三分鐘操作體驗影片](deliverables/2026-12-16/校園代買網站操作體驗_3分鐘.mp4)
- [三頁系統介紹簡報](deliverables/2026-12-16/校園代買系統介紹_3頁簡報.pptx)
